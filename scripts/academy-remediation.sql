BEGIN;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ;
-- Existing accounts keep access. New self-service signups explicitly require verification.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS email_verification_required BOOLEAN NOT NULL DEFAULT FALSE;
CREATE TABLE IF NOT EXISTS "AccountToken" (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, email TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS account_token_user_kind ON "AccountToken" (user_id, kind, created_at);
CREATE TABLE IF NOT EXISTS "SiteContent" (id TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT '{}'::jsonb, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS "MailOutbox" (
  id TEXT PRIMARY KEY, dedupe_key TEXT UNIQUE NOT NULL, recipient TEXT NOT NULL, subject TEXT NOT NULL,
  body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', attempts INT NOT NULL DEFAULT 0,
  last_error TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), sent_at TIMESTAMPTZ
);
ALTER TABLE "MailOutbox" ADD COLUMN IF NOT EXISTS provider_id TEXT;
ALTER TABLE "MailOutbox" ADD COLUMN IF NOT EXISTS delivery_status TEXT;
-- Remove the old exposed passwords and prevent approval of legacy requests.
UPDATE "PasswordChangeRequest" SET requested_old_password = NULL, requested_new_password_plain = NULL,
  new_password_hash = '', status = CASE WHEN status = 'pending' THEN 'cancelled' ELSE status END;
UPDATE "HomepageSetting" SET add_balance_whatsapp_number = NULL
  WHERE regexp_replace(COALESCE(add_balance_whatsapp_number, ''), '[^0-9]', '', 'g') = '966' || '553612356';
UPDATE "HomepageSetting" SET whatsapp_url = NULL
  WHERE whatsapp_url LIKE '%' || '966' || '553612356' || '%';
UPDATE "HomepageSetting" SET subscriptions_enabled = FALSE;
UPDATE "HomepageSetting" SET hero3_title = 'تعلّم الإعلام وصناعة المحتوى'
  WHERE hero3_title = 'المنصة الشاملة رقم 1';
UPDATE "HomepageSetting" SET hero3_subtitle = 'خطوتك القادمة تبدأ بكورس عملي'
  WHERE hero3_subtitle LIKE '%مليون طالب%';
-- Archive demo courses to preserve historical records and dependent student data.
UPDATE "Course" SET is_published = FALSE, updated_at = NOW() WHERE id LIKE 'demo-media-course-%';
-- Empty demo categories can be removed; categories with real content remain intact.
DELETE FROM "Category" c WHERE c.id LIKE 'demo-media-category-%'
  AND NOT EXISTS (SELECT 1 FROM "Course" WHERE category_id = c.id);
COMMIT;
