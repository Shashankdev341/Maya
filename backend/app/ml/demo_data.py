"""Balanced email corpus fallback when real benchmark CSVs are not yet placed in backend/data/raw/."""

from __future__ import annotations

import random

import pandas as pd


def generate_email_corpus(n_samples: int = 1600, seed: int = 42) -> pd.DataFrame:
    """Generate realistic legitimate, borderline, and phishing emails."""
    rng = random.Random(seed)

    legit_pool = [
        ("Weekly Engineering Sync Notes", "team.lead@company.com", "Hi team, attached are the notes from today's sprint review. Our next milestone is scheduled for Friday. Please review open tickets on https://github.com/org/platform/issues before noon. Regards, Ananya"),
        ("Order Shipped: Tracking Summary", "updates@amazon.in", "Hello, your recent order #48219 has been dispatched. Track your shipment anytime inside your account at https://www.amazon.in/gp/css/order-history. Thank you for shopping with us."),
        ("Monthly Invoice Available", "billing@stripe.com", "Hi, your monthly cloud hosting invoice is now ready inside your billing console at https://stripe.com/docs/billing. No action is needed if autopay is active."),
        ("Research Paper Reading Group", "prof.mehta@university.edu", "Hi everyone, this week we are discussing a survey on Explainable AI for cybersecurity. Paper link: https://arxiv.org/abs/2401.12345. See you in Room 3B at 4 PM."),
        ("Internship Report Draft Reminder", "advisor@university.edu", "Hi Shashank, friendly reminder that the draft internship report is due Friday. Upload your PDF directly to https://docs.google.com/document/d/report-draft when ready."),
        ("New Sign-In Notice", "noreply@github.com", "We noticed a new sign-in to your GitHub account from Chrome on Windows. If this was you, no action is needed. Otherwise visit https://github.com/settings/security to review active sessions."),
        ("Team Lunch This Thursday", "hr@company.com", "Hi all, we are organizing a casual team lunch this Thursday at 1 PM near the atrium. Let me know if you have any dietary preferences. See you there!"),
        ("Conference Registration Confirmed", "events@ieee.org", "Thank you for registering for the Applied Machine Learning Workshop. Schedule and venue updates are available at https://www.ieee.org/conferences/events."),
        ("Quarterly Product Digest", "newsletter@python.org", "Welcome to our quarterly release newsletter. Highlights include documentation updates and performance improvements. Read more at https://blog.python.org/releases."),
        ("Meeting Room Changed to 204", "vikram@company.com", "Quick urgent heads up — today's 3 PM design review moved to room 204 because the projector is being serviced. No links required, just see you shortly."),
        ("Password Updated Successfully", "security@microsoft.com", "Your account password was changed a few minutes ago from your browser settings as requested. You do not need to reply or click any link."),
        ("Pull Request Review Requested", "dev@company.com", "Hey, could you review PR #142 when convenient? It updates SHAP explanation formatting and adds unit tests: https://github.com/org/phishguard/pulls."),
    ]

    borderline_legit_pool = [
        ("Action Required: Update Alumni Profile", "alumni@university.edu", "Dear member, our annual alumni directory update closes soon. Please review your details at https://alumni.university.edu/profile before the weekend."),
        ("Security Best Practices Reminder", "digest@google.com", "Hello, remember never to share your password or OTP with anyone. Updated MFA guidance is available at https://support.google.com/accounts/answer/185839."),
        ("Event Ticket Invoice Pending", "events@acm.org", "Hello, your workshop ticket invoice ($45) is pending payment before next week. Manage registration on https://www.acm.org/registration."),
        ("Project Deadline This Evening", "manager@company.com", "Urgent reminder to verify your updated slide deck before the 6 PM client call. No credentials needed, just share the latest link in Slack."),
    ]

    phish_pool = [
        ("Urgent Account Verification", "security@paypal-alert.xyz", "Dear Customer, your account will be suspended today. Verify your account immediately using the following link: http://example-login.com. Regards, Security Team"),
        ("URGENT: PayPal Account Suspended", "alerts@paypal-secure.top", "Dear Customer, we detected unauthorized activity on your account. Failure to verify your password and bank account within 24 hours will result in permanent suspension: http://paypal.com.secure-verify-login.xyz/auth/signin"),
        ("Final Notice: Complete Bank KYC & OTP", "kyc@hdfc-verify.click", "Dear Valued Customer, your bank account is frozen due to incomplete KYC. Act now! Submit your OTP, PIN, and card number immediately: http://hdfcbank.com.kyc-update.click/verify/login"),
        ("Security Alert: Suspicious Sign-In", "support@ms-check.top", "Dear User, suspicious activity detected from an unknown IP. Your account will be locked immediately unless you confirm your login credentials at <a href=\"http://198.51.100.42:8080/microsoft/login\">https://login.microsoftonline.com</a> right away!"),
        ("Action Required: Billing Declined", "billing@netflix-renew.shop", "Dear Member, your payment expired today. Update your credit card and CVV immediately using https://bit.ly/netflix-billing-99x to avoid suspension!"),
        ("Congratulations! You Won $500,000!!", "claims@intl-lottery.buzz", "CONGRATULATIONS!! Dear lucky winner, you have won $500,000 in our international lottery! Claim your reward by sending your bank account and routing number to http://claim-prize-winner.buzz/lottery"),
        ("Apple ID Locked — Immediate Action", "noreply@apple-alert.online", "Dear Account Holder, unauthorized login attempts compromised your Apple ID. Log in to verify your password and passcode within 12 hours: http://xn--appl-8va.secure-check.xyz/unlock/auth"),
        ("Tax Refund Pending — Claim Now", "refunds@tax-notice.work", "Dear Client, your tax refund of $1,240 is pending approval. Confirm your SSN and bank account details immediately: http://refund-portal.work/irs/claim?ref=48192"),
        ("IT Notice: Urgent Password Reset", "it-security@gmail.com", "Dear User, all staff must reset their corporate password within 6 hours or lose email access. Submit your old password and OTP here: http://company-mail-reset.support/webscr/login"),
        ("DHL Delivery Failed — Customs Fee", "shipping@dhl-fee.cfd", "Dear Customer, your package is blocked. Pay a small clearance fee and verify your credit card CVV immediately: http://dhl.com.package-fee.cfd/confirm/payment"),
        ("Crypto Wallet Audit Required", "alert@coinbase-audit.icu", "URGENT! Suspicious activity detected on your Coinbase wallet. Validate your seed phrase immediately to keep funds unlocked: http://coinbase.com.wallet-audit.icu/verify"),
        ("Overdue Shared Invoice — Sign In", "finance@invoice-relay.top", "Dear colleague, review the overdue invoice via <a href=\"http://dropbox-invoice-check.top/signin\">https://www.dropbox.com/sh/invoice</a>. Enter your email password to view."),
        ("Account Deactivation Warning", "admin@bank-alert.ml", "Last warning! Your account will be deactivated today. Enter your one-time password and verify your identity immediately: http://185.220.101.14/bank/kyc/otp"),
        ("Verify Account To Avoid Lockout", "security-team@hotmail.com", "Dear Customer, urgent verification required immediately. Confirm your account login and password at http://account-verify-portal.online/login before midnight."),
    ]

    legit_prefix = ["", "RE: ", "FWD: ", "[Update] "]
    phish_prefix = ["", "URGENT: ", "ALERT: ", "ACTION REQUIRED: ", "FINAL NOTICE: "]
    legit_tail = ["", " Thanks!", " Best regards.", " Let me know if you have questions."]
    phish_tail = ["", " Do not ignore this message.", " Respond right away!", " Security Team."]

    rows = []
    half = n_samples // 2
    for i in range(half):
        if i % 6 == 0:
            subj, sender, body = rng.choice(borderline_legit_pool)
        else:
            subj, sender, body = rng.choice(legit_pool)
        rows.append(
            {
                "subject": rng.choice(legit_prefix) + subj,
                "sender": sender,
                "content": body + rng.choice(legit_tail) + (f" [ID-{rng.randint(1000,9999)}]" if rng.random() < 0.6 else ""),
                "label": 0,
            }
        )

    for i in range(n_samples - half):
        subj, sender, body = rng.choice(phish_pool)
        mutated = body.replace("48192", str(rng.randint(10000, 99999))).replace("1,240", f"{rng.randint(450, 3900):,}")
        rows.append(
            {
                "subject": rng.choice(phish_prefix) + subj,
                "sender": sender,
                "content": mutated + rng.choice(phish_tail),
                "label": 1,
            }
        )

    return pd.DataFrame(rows).drop_duplicates(subset=["subject", "content"]).sample(frac=1.0, random_state=seed).reset_index(drop=True)
