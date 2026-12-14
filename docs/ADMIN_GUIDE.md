# Staff guide: how to use the temple staff area

For temple staff. No technical knowledge needed. Open the website address followed by `/admin` (for example `https://your-site/admin`) and sign in.

## 1. Signing in
- Use the e-mail and password your super admin gave you.
- **First thing:** click **My account** and change the temporary password to your own (at least 12 characters, easy for you to remember, hard to guess).
- If you type the password wrong several times, wait 15 minutes. This protects the account.
- Always click **Sign out** on a shared computer.

## 2. What you can see depends on your role
| Role | Can edit |
|---|---|
| **Super admin** | Everything, and is the only one who can **approve translations**, add staff and read the activity log |
| **Editor** | Temple details, pages, announcements, opening hours, special days, daily pooja timetable, events |
| **Booking manager** | Poojas and sevas (booking requests arrive in a later phase) |
| **Finance** | Donation categories (donation records arrive in a later phase) |

If you open a page your role does not allow, you are sent back to the dashboard with a message. Nothing is lost.

## 3. Editing website content
1. Click **Website content**, then the area you want (for example *Events and festivals*).
2. Click an item to edit it, or **Add …** to create a new one.
3. Fill in the three languages. **English is required**: it is shown if another language is empty.
4. Tick **Published** for it to appear on the website. Untick it to hide it without deleting.
5. Click **Save**. The public website updates within a few minutes.

**Good to know**
- Fields with a red problem message were not saved. Read the message, fix the field, and save again. What you typed is kept.
- Times use the 24-hour clock in India time (for example 18:30 for 6:30 PM).
- Offerings are typed in rupees (251 or 251.50).
- Deleting asks "Are you sure?" and cannot be undone. Hiding (unticking Published) is usually better.
- **Temple details → "confirmed by the temple" boxes:** tick one only when temple management has confirmed that information in writing. Until then the website tells visitors to confirm with the temple.

## 4. How translations are reviewed
Every text has a **review state for each language** (English, Tamil, Hindi):

1. **Draft**: written, not yet checked. All new texts start here.
2. **Reviewed**: a fluent speaker has checked it.
3. **Temple approved**: temple management has signed it off. **Only a super admin can set this.**

**Important rules (the system enforces them):**
- If you **change the words** of a language that was Reviewed or Approved, that language **goes back to Draft** automatically, because the new words have not been checked.
- Changing the Tamil never changes the English approval, and the other way round.
- Only a super admin can approve or withdraw an approval.

**Where to work:** open **Translation review**. It shows how many texts are in each state per language, lets you filter (for example "Tamil, Draft"), and has one-click buttons: **Mark reviewed** for everyone, **Approve** for super admins.

**What visitors see:** until every text in a language is approved, the website shows a small notice that some text is waiting for the temple's approval.

## 5. Staff accounts (super admin only)
- **Add a staff member:** enter name, e-mail and role, then **Create account**. A temporary password is shown **once**. Copy it and give it to the person privately (not in a public group). If you lose it, use **Reset password…**.
- **Change a role / deactivate:** change the role or untick **Active**, then **Save**. A deactivated person cannot sign in.
- There must always be **at least one active super admin**; the system refuses a change that would remove the last one.

## 6. Activity log (super admin only)
Shows the latest 200 changes: **who** changed **which fields** and **when**. It never shows names or phone numbers of devotees, and nobody can change or delete it.

## 7. If something goes wrong
| Problem | What to do |
|---|---|
| "Your role is not allowed to do that." | Ask a super admin if your role should change |
| "Something … already exists" | The code or date is already used. Change it |
| Nothing seems to save | Check for red messages. If none, wait a minute and try again, then tell the website administrator |
| Your change is not on the website yet | Wait up to 5 minutes and refresh |
| You forgot your password | Ask a super admin to **Reset password…** |

## 6. Pooja bookings (super admin and booking manager)
### How a request travels
1. A devotee chooses a pooja and a date on the website and sends a request. They get a **reference** (like SAI-1A2B3C4D).
2. The request **holds one place** on that date and appears in **Pooja bookings** as *Pending*. Nothing is confirmed yet.
3. You **Confirm** or **Decline** it, optionally adding a short message the devotee will see when they check their status.
4. If you decline or cancel, the place goes back to the date automatically.

### Working the queue
- **Pooja bookings** shows pending requests first (soonest date first). Use the status buttons to filter.
- Click a reference to open it: you see the devotee's name, phone, message, the pooja and date, and the **history** (who did what, when).
- **Message on WhatsApp** opens WhatsApp with a ready message in the devotee's language (with their reference and the current status). You press Send yourself. **Call** dials their number. No paid service is involved.
- Allowed changes: *Pending → Confirmed / Declined / Cancelled*; *Confirmed → Cancelled / Completed*. Declined, Cancelled and Completed are final.
- Devotees can cancel their own pending or confirmed request online. You will see it as *Cancelled* with "Devotee" in the history.

### Booking slots (the dates devotees can pick)
- **Booking slots → Open new dates:** choose the pooja, the time, how many places, a date range and the weekdays (for example every Thursday for 8 weeks). Dates that already exist are skipped. Devotees can only request dates up to **120 days ahead**.
- Each date shows **"X of Y places held"**. Change the number of places or untick **Open for requests** to close a date without deleting it.
- You cannot reduce places below the number already held, and you cannot delete a date that has requests (close it instead).
- A pooja only appears on the booking page when it is **Published**, marked **Needs an advance request**, and has at least one open date with places left.

### Privacy
Names and phone numbers are visible only to booking managers and super admins. Do not copy them into public chats. `supabase/retention.sql` is an optional script for removing old records once temple management decides how long to keep them.
