# Brevo SMTP + Verification Code (OTP) Setup Guide

Viridian Nexus Development Ltd. uses **one-time numeric verification codes (`{{ .Token }}`)** via **Brevo Custom SMTP** for both account registration and password recovery.

Using codes instead of clickable confirmation links ensures:
- Antivirus / email pre-fetch scanners never accidentally invalidate tokens (`otp_expired`).
- Brevo delivers branded corporate emails from `noreply@viridiannexus.com` (300 free emails/day on Brevo's free tier, with no 2-emails/hour Supabase cap).
- Clients can copy or type the 6-digit code from any device directly on `/auth`.

---

## 1. Authenticate `viridiannexus.com` in Brevo (5 minutes)

1. Log in to **Brevo Dashboard** → **Senders, Domains & Dedicated IPs** → **Domains** → **Add a domain**.
2. Enter `viridiannexus.com` and select your DNS provider (or copy the manual DNS records).
3. Add the **DKIM**, **Brevo validation TXT**, and **DMARC** records shown by Brevo into your `viridiannexus.com` domain DNS panel.
4. Click **Verify & Authenticate** in Brevo until all records show green checkmarks.
5. Go to **Senders** and add `noreply@viridiannexus.com` with sender name **`Viridian Nexus Development Ltd.`**.
6. Go to **SMTP & API → SMTP tab → Generate a new SMTP key** and copy your **SMTP Server**, **Login**, and **SMTP Key**.

---

## 2. Connect Brevo to Supabase Custom SMTP

Open **Supabase Dashboard → Project Settings → Authentication → SMTP Settings**, enable **Enable Custom SMTP**, and enter:

| Setting | Value |
| :--- | :--- |
| **Sender email** | `noreply@viridiannexus.com` |
| **Sender name** | `Viridian Nexus Development Ltd.` |
| **Host** | `smtp-relay.brevo.com` |
| **Port** | `587` |
| **Username** | Your Brevo **SMTP Login** (shown on Brevo → SMTP & API → SMTP) |
| **Password** | Your generated **Brevo SMTP Key** *(not your Brevo account password)* |
| **Minimum interval per user** | `60` seconds *(matches the UI resend cooldown)* |

Click **Save**.

---

## 3. Configure Supabase Auth URLs & Email OTP Settings

### A. URL Configuration (**Authentication → URL Configuration**)
Set these even with OTP enabled so any fallback Auth flows resolve cleanly:
- **Site URL:** `https://viridiannexus.vercel.app` *(update to `https://www.viridiannexus.com` once the custom domain DNS points to Vercel)*
- **Redirect URLs:**
  ```text
  https://viridiannexus.vercel.app/**
  https://www.viridiannexus.com/**
  https://viridiannexus.com/**
  http://localhost:5173/**
  ```

### B. Email OTP Settings (**Authentication → Providers → Email**)
- Ensure **Confirm email** is **Enabled**.
- Keep **Email OTP Length** at **6** (the frontend accepts 6–8 digits seamlessly).
- Set **Email OTP Expiration** to `3600` seconds (1 hour) or your preferred duration.

---

## 4. Install Branded Code-Only Email Templates

Open **Supabase Dashboard → Authentication → Emails → Templates** and paste the HTML files below.

> **Important:** These templates use `{{ .Token }}` **only** (no `{{ .ConfirmationURL }}` link) so security scanners cannot click and expire the code before your client enters it.

| Supabase Template | Subject Line | HTML File |
| :--- | :--- | :--- |
| **Confirm signup** | `{{ .Token }} is your Viridian Nexus Verification Code` | [confirm-signup.html](confirm-signup.html) |
| **Reset password** | `{{ .Token }} is your Viridian Nexus Password Reset Code` | [reset-password.html](reset-password.html) |
| **Change email address** | `{{ .Token }} is your Viridian Nexus Email Change Code` | [change-email.html](change-email.html) |

*(Note: Once `viridiannexus.com` is live on Vercel, `https://viridiannexus.com/logo.png` inside the templates loads the official company emblem directly in the email header.)*
