# Dashboard feature setup

This update adds dashboard navigation, month calendar, host appointments list/cancel, weekly availability, public booking, guest cancellation using appointment ID and email, and MongoDB persistence.

## Install / run
1. Merge the files into the existing project (preserve `.env`).
2. Ensure `.env` has `MONGO_URI=...`.
3. Run `npm install` then `npm run dev`.
4. Sign in and open Dashboard.
5. Set availability and save.
6. Copy booking link and test in a separate browser/incognito window.

## Routes
- `GET /api/me` profile (authenticated)
- `GET/PUT /api/availability/me` weekly availability (authenticated)
- `GET /api/appointments/me` host's appointments (authenticated)
- `DELETE /api/appointments/:id` cancel appointment (authenticated)
- `GET /api/public/slots?host=email&date=YYYY-MM-DD` public slots
- `POST /api/public/book` create appointment
- `POST /api/public/cancel` guest cancellation by ID/email

Use the booking page `book.html?host=host-email`. The implementation is a course prototype: email-only cancellation isn't email-verified, and production deployments should add verification, CSRF protections, stricter rate limits, and robust timezone handling.
