-- Forward-only hardening derived from the approved ERD, schema comments, and
-- OpenAPI invariants. Existing applied migrations are not edited.
-- The USD-only invoice CHECK is omitted because the current local seed still
-- contains invoice 00000000-0000-4000-8000-000000000203 with currency EUR.
-- PDF token timestamp CHECKs are omitted because seed tokens 262 and 263 were
-- inserted with redeemed_at/expires_at earlier than created_at.

ALTER TABLE owner_users
  ADD CONSTRAINT chk_owner_users_singleton CHECK (id = 1),
  ADD CONSTRAINT chk_owner_email_lowercase CHECK (email = lower(email));

ALTER TABLE studio_settings
  ADD CONSTRAINT chk_studio_settings_singleton CHECK (id = 1),
  ADD CONSTRAINT chk_studio_logo_size
    CHECK (logo_size_bytes IS NULL OR (logo_size_bytes >= 0 AND logo_size_bytes <= 2097152)),
  ADD CONSTRAINT chk_studio_logo_type
    CHECK (logo_content_type IS NULL OR logo_content_type IN ('image/png', 'image/jpeg')),
  ADD CONSTRAINT chk_studio_timezone CHECK (timezone = 'Asia/Beirut');

ALTER TABLE clients
  ADD CONSTRAINT chk_clients_payment_terms_nonnegative CHECK (default_payment_terms_days >= 0),
  ADD CONSTRAINT chk_clients_email_lowercase CHECK (email = lower(email));

ALTER TABLE invoice_number_counters
  ADD CONSTRAINT chk_invoice_counter_year CHECK (calendar_year BETWEEN 2000 AND 9999),
  ADD CONSTRAINT chk_invoice_counter_sequence CHECK (last_sequence BETWEEN 0 AND 9999);

ALTER TABLE invoices
  ADD CONSTRAINT chk_invoice_due_date_not_before_issue_date CHECK (due_date >= issue_date),
  ADD CONSTRAINT chk_invoice_vat_rate CHECK (vat_rate_basis_points = 1100),
  ADD CONSTRAINT chk_invoice_amounts_nonnegative
    CHECK (subtotal_cents >= 0 AND vat_cents >= 0 AND total_cents >= 0),
  ADD CONSTRAINT chk_invoice_total_matches_components
    CHECK (total_cents = subtotal_cents + vat_cents),
  ADD CONSTRAINT chk_invoice_vat_disabled_zero CHECK (vat_enabled OR vat_cents = 0),
  ADD CONSTRAINT chk_invoice_number_format
    CHECK (invoice_number IS NULL OR invoice_number ~ '^INV-[0-9]{4}-[0-9]{4}$'),
  ADD CONSTRAINT chk_sent_invoice_has_issue_artifacts CHECK (
    lifecycle <> 'sent' OR (
      invoice_number IS NOT NULL AND sent_at IS NOT NULL AND sent_to_email IS NOT NULL
      AND sent_pdf_storage_key IS NOT NULL AND sent_pdf_sha256 IS NOT NULL
      AND sent_pdf_generated_at IS NOT NULL
    )
  ),
  ADD CONSTRAINT chk_void_invoice_has_timestamp
    CHECK (lifecycle <> 'void' OR voided_at IS NOT NULL);

ALTER TABLE invoice_line_items
  ADD CONSTRAINT chk_invoice_line_number_positive CHECK (line_number > 0),
  ADD CONSTRAINT chk_invoice_line_quantity_positive CHECK (quantity > 0),
  ADD CONSTRAINT chk_invoice_line_amounts_nonnegative
    CHECK (unit_price_cents >= 0 AND line_total_cents >= 0);

ALTER TABLE payments
  ADD CONSTRAINT chk_payment_amount_positive CHECK (amount_cents > 0);

ALTER TABLE operational_alerts
  ADD CONSTRAINT chk_operational_alert_one_source CHECK (
    (email_attempt_id IS NOT NULL AND job_run_id IS NULL)
    OR (email_attempt_id IS NULL AND job_run_id IS NOT NULL)
  );

CREATE OR REPLACE FUNCTION allocate_invoice_number(p_calendar_year smallint)
RETURNS varchar(13)
LANGUAGE plpgsql
AS $$
DECLARE
  v_sequence integer;
BEGIN
  INSERT INTO invoice_number_counters AS counter_row
    (calendar_year, last_sequence, updated_at)
  VALUES
    (p_calendar_year, 1, clock_timestamp())
  ON CONFLICT (calendar_year)
  DO UPDATE SET
    last_sequence = counter_row.last_sequence + 1,
    updated_at = clock_timestamp()
  RETURNING last_sequence INTO v_sequence;

  RETURN format('INV-%s-%s', p_calendar_year, lpad(v_sequence::text, 4, '0'));
END;
$$;

CREATE OR REPLACE FUNCTION enforce_invoice_line_items_draft_only()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_invoice_id uuid;
  v_lifecycle invoice_lifecycle;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_invoice_id := OLD.invoice_id;
  ELSE
    v_invoice_id := NEW.invoice_id;
  END IF;

  SELECT lifecycle INTO v_lifecycle FROM invoices WHERE id = v_invoice_id FOR UPDATE;
  IF v_lifecycle <> 'draft' THEN
    RAISE EXCEPTION 'Invoice line items can only be changed while the invoice is a draft.'
      USING ERRCODE = '23514';
  END IF;

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_invoice_line_items_draft_only
BEFORE INSERT OR UPDATE OR DELETE ON invoice_line_items
FOR EACH ROW EXECUTE FUNCTION enforce_invoice_line_items_draft_only();

-- Prisma @updatedAt already maintains clients.updated_at. Other tables keep
-- application or default timestamps; database triggers are added only where
-- the current Prisma schema does not already own updated_at.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_owner_users_updated_at
BEFORE UPDATE ON owner_users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_studio_settings_updated_at
BEFORE UPDATE ON studio_settings
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_invoices_updated_at
BEFORE UPDATE ON invoices
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
