-- Brings a database restored from splitData up to date with server.js.
-- Run once after restoring. Safe to run again.

BEGIN;

-- Columns used by signup and login
ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS full_name varchar(255),
    ADD COLUMN IF NOT EXISTS email varchar(255);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_key ON public.users (LOWER(email));
CREATE UNIQUE INDEX IF NOT EXISTS users_username_key ON public.users (LOWER(username));

-- Give each expense its own id so a user can have more than one
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'expenses'
          AND column_name = 'expense_id'
    ) THEN
        ALTER TABLE public.expenses DROP CONSTRAINT IF EXISTS expenses_pkey;
        ALTER TABLE public.expenses
            ADD COLUMN expense_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY;
    END IF;
END $$;

-- Hash the plain-text sample passwords so those users can log in
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;

UPDATE public.users
SET password = public.crypt(password, public.gen_salt('bf', 12))
WHERE password !~ '^\$2[aby]\$[0-9]{2}\$.{53}$';


-- ==========================================
-- PHASE 2: NOTIFICATIONS TABLE
-- ==========================================

CREATE TABLE IF NOT EXISTS public.notifications (
    notification_id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id integer NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
    expense_id integer REFERENCES public.expenses(expense_id) ON DELETE CASCADE,
    notification_type varchar(50) NOT NULL,
    message varchar(500) NOT NULL,
    is_read boolean NOT NULL DEFAULT FALSE,
    created_at timestamp with time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS notifications_user_id_idx
ON public.notifications(user_id);

CREATE INDEX IF NOT EXISTS notifications_unread_idx
ON public.notifications(user_id, is_read);


COMMIT;


