# Send branded booking confirmation PDFs from Calendly using TemplateFox

## Summary

This workflow turns every Calendly booking into a **branded PDF confirmation** — with your logo, host photo, prep questions, and reschedule links — sent automatically to the invitee and archived in Google Drive. It replaces the plain-text confirmation Calendly sends by default with a polished, on-brand document that fits how a paid coach, consultant, or sales rep wants to show up.

## Problem Solved

The default Calendly confirmation email is functional but generic — same template for every coach, consultant, and SaaS rep on the platform. For services charging premium rates, that mismatch erodes trust before the call even starts.

Without this workflow, sending a branded confirmation means:

- Manually building a custom email template for every event type
- Forgetting to include prep instructions for first-time clients
- Having no archive of confirmations sent (no audit trail for client questions later)
- Re-doing the work every time you tweak your branding or pricing

This workflow gives every booking a confirmation PDF that matches your brand — automatically, every time, archived for your records.

## Who Can Benefit

- **Coaches and consultants** charging by the hour who want their first touchpoint to feel premium
- **Sales reps and account executives** sending demo confirmations to enterprise prospects
- **Therapists and health practitioners** issuing on-brand confirmations with intake instructions
- **Agencies and freelancers** running discovery calls and wanting a polished pre-call document
- **Service businesses** (legal, accounting, financial advisors) where the confirmation doubles as a record of the appointment

## Prerequisites

- [TemplateFox](https://templatefox.com) account with an API key (free tier available)
- Calendly account with API access (any paid plan)
- Google account with Gmail and Drive enabled
- Install the **TemplateFox** community node from Settings → Community Nodes

## Setting Up Your Template

The fastest path is to use the ready-made **[Calendly Booking Confirmation](https://templatefox.com/templates/booking-confirmation/calendly-booking-confirmation)** template — it's designed specifically for this workflow and exposes the nine fields the Calendly payload provides (event name, host, invitee, schedule, timezone, location, reschedule/cancel URLs). Duplicate it into your account, swap the placeholder logo and brand text in the visual editor, and you're set.

Prefer to design your own? Two alternatives:

1. **Start from another example** — Browse [booking confirmation templates](https://templatefox.com/templates/booking-confirmation), duplicate one, and customize it
2. **Create from scratch** — Design your own confirmation in the [TemplateFox editor](https://app.templatefox.com)

Whichever route you take, once your template is selected in the TemplateFox node its fields load automatically. Drag each field from the Calendly trigger output panel onto the matching template field. **No code needed.**

## Workflow Details

**Step 1: Calendly Trigger — New Booking**
Fires on every `invitee.created` event. The trigger receives the full Calendly payload: invitee details, event details, host details, location, custom prep answers, and cancel/reschedule URLs.

**Step 2: TemplateFox — Generate Booking Confirmation**
Maps the Calendly payload directly to your confirmation template fields and renders a branded PDF. Static fields like your logo, brand colours, and host photo should be set inside the template editor itself — they don't need to flow through n8n.

**Step 3: Download PDF**
An HTTP Request node downloads the rendered PDF as a binary file, ready to be attached to the email and uploaded to Drive.

**Step 4: Archive to Google Drive**
Uploads the PDF to your chosen Drive folder, named `booking-<email>.pdf` for easy lookup. The node returns a permanent `webViewLink` that's used in the email body.

**Step 5: Email Invitee**
Sends a styled HTML email with the PDF attached, plus a Drive link as backup, plus inline reschedule and cancel links pulled from the Calendly payload. Subject line uses the event name automatically.

The whole pipeline runs in a single horizontal chain — clean to read, easy to debug.

## Customization Guidance

- **Static template content:** Set your logo, brand colours, and host photo directly in the TemplateFox template editor — they never change between bookings.
- **Slack notification to host:** Add a Slack node after the Drive step to ping the host in #bookings with the prep answers, so they walk into the call prepared.
- **Branch by event type:** Add an `IF` node before TemplateFox to route paid vs free events to different templates — paid bookings get a more detailed PDF with payment confirmation.
- **CC the host:** Add a second Gmail node sending the same PDF to the host as a record.
- **Replace Drive with Notion or Airtable:** If your team tracks bookings elsewhere, swap the Drive node for a Notion `Create Page` or Airtable `Create Record` step — pass the PDF download URL instead of uploading the binary.
- **Cancellation flow:** Duplicate the workflow, swap the trigger event for `invitee.canceled`, and use a different template to send a polite cancellation confirmation with rebook CTA.

**Note:** This template uses the [TemplateFox community node](https://www.npmjs.com/package/n8n-nodes-templatefox). Install it from Settings → Community Nodes.

**Full tutorial:** [templatefox.com/n8n/calendly-pdf-confirmation](https://templatefox.com/n8n/calendly-pdf-confirmation)
