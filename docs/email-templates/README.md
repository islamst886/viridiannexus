# Viridian Nexus — Supabase Auth Email Templates

Clean, above-the-fold OTP email templates for Viridian Nexus Development Ltd. designed to match transactional emails (such as Brevo and Stripe) and trigger Gmail's native **Copy code** OTP card automatically.

---

## Step 1: Set Email OTP Length to `6` in Supabase

Email clients strip `<button>` click handlers and JavaScript (`navigator.clipboard`). Gmail renders its native blue **Copy code** action card automatically only when it recognizes a standard **6-digit** verification code with clear OTP phrasing.

1. Open **Supabase Dashboard → Authentication → Sign In / Providers**.
2. Click the **`Email >`** row to expand it.
3. Set **Email OTP Length** from `8` to **`6`**.
4. Confirm **Confirm email** is toggled **ON**, then click **Save**.

---

## Step 2: Paste Templates into Supabase

Open **Supabase Dashboard → Authentication → Emails (Templates)** and update each template's **Subject** and **Message Body (Source)**:

| Supabase Template | Recommended Subject Line | HTML File |
| :--- | :--- | :--- |
| **Confirm signup** | `[Viridian Nexus] Your verification code` | [confirm-signup.html](./confirm-signup.html) |
| **Reset password** | `[Viridian Nexus] Password reset code` | [reset-password.html](./reset-password.html) |
| **Change email address** | `[Viridian Nexus] Confirm your new email address` | [change-email.html](./change-email.html) |

> **Why omit `{{ .Token }}` from the Subject?**
> Keeping the Subject clean (`[Viridian Nexus] Your verification code`) avoids truncating the brand prefix and lets Gmail display the dedicated interactive **Copy code** card above the email body.

> **Why omit `{{ .ConfirmationURL }}`?**
> Email security scanners pre-fetch links and invalidate single-use tokens before the user clicks. These templates use `{{ .Token }}` exclusively inside a `user-select: all` box so clicking selects all 6 digits cleanly in any email client.
