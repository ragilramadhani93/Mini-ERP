-- Migration: Aggregated customer deposit balances + atomic sales return RPC

CREATE OR REPLACE FUNCTION get_customer_deposit_balances()
RETURNS TABLE (customer_name TEXT, balance BIGINT)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT customer_name, COALESCE(SUM(amount), 0)::BIGINT AS balance
  FROM customer_deposits
  GROUP BY customer_name
  ORDER BY customer_name;
$$;

CREATE OR REPLACE FUNCTION process_sales_return(
  p_sale_id UUID,
  p_invoice_number TEXT,
  p_customer_name TEXT,
  p_return_items JSONB,
  p_total_product_amount BIGINT,
  p_shipping_cost BIGINT,
  p_total_refund BIGINT,
  p_reason TEXT,
  p_created_by UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_return_id UUID;
  v_item JSONB;
  v_product_id UUID;
  v_sku_id UUID;
  v_qty INTEGER;
BEGIN
  INSERT INTO sales_returns (
    sale_id, invoice_number, customer_name, return_items,
    total_product_amount, shipping_cost, total_refund,
    reason, status, created_by
  ) VALUES (
    p_sale_id, p_invoice_number, p_customer_name, p_return_items,
    p_total_product_amount, p_shipping_cost, p_total_refund,
    p_reason, 'completed', p_created_by
  ) RETURNING id INTO v_return_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_return_items) LOOP
    v_product_id := (v_item->>'product_id')::UUID;
    v_sku_id := CASE WHEN (v_item->>'sku_id') IS NOT NULL AND (v_item->>'sku_id') <> '' THEN (v_item->>'sku_id')::UUID ELSE NULL END;
    v_qty := (v_item->>'quantity')::INTEGER;

    IF v_sku_id IS NOT NULL THEN
      UPDATE product_skus
      SET current_stock = COALESCE(current_stock, 0) + v_qty
      WHERE id = v_sku_id;
    END IF;

    PERFORM add_stock_movement(
      v_product_id,
      v_qty,
      'in'::movement_type,
      'return_in'::movement_reason,
      'Retur dari ' || p_invoice_number || CASE WHEN v_sku_id IS NOT NULL THEN ' (Varian)' ELSE '' END,
      p_created_by
    );
  END LOOP;

  INSERT INTO cash_transactions (
    type, category, amount, reference_type, reference_id, description, created_by
  ) VALUES (
    'out', 'refund', p_total_refund, 'sales_returns', p_sale_id,
    'Retur ' || p_invoice_number || COALESCE(' - ' || p_customer_name, '') || COALESCE(' (' || p_reason || ')', ''),
    p_created_by
  );

  RETURN jsonb_build_object('success', true, 'return_id', v_return_id);
END;
$$;
