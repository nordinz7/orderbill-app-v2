# Orderbill

Offline mobile app for a small business to track orders, billing and payments. All data stays on the phone.

## Database (SQLite)

customers

- id
- name
- phone
- address
- created_at
- updated_at
- deleted_at (soft delete)

entries

- id
- customer_id (foreign key to customers)
- type (opening, order, payment)
- date (YYYY-MM-DD)
- description (optional)
- quantity (required for order, empty for others; decimals allowed)
- amount (cents; required for opening and payment, empty on an order = not priced yet)
- created_at
- updated_at
- deleted_at (soft delete)

settings

- key (primary key)
- value

### Rules

- Balance = opening + priced orders - payments, ignoring deleted rows. Always calculated, never stored.
- Payments are saved as positive amounts and only displayed with a minus sign.
- An empty amount means "not priced yet". 0 means free.
- One opening entry per customer. It can be negative if they paid in advance.
- Orders have one flat amount. There is no rate.
- Entries are sorted by date, then id.

## 1. Main tab

- customer list
  - outstanding balance on each customer
  - plus button to add a customer
  - phone prefix is chosen separately from the number, starting with the company's country
  - search by name or phone
  - edit button on each customer
  - tap a customer to open their entries
- entries screen
  - tap the customer name to open customer details
  - table columns: date, description, quantity, amount
  - dates outside the current year show a short year, such as 28 Nov ’25
  - shaded, bold "balance" line between rows after each payment (last one if several in a row)
  - current balance fixed above the add buttons, with count of orders not priced
  - highlight the rows of orders not priced; only the current balance counts them
  - a pencil button to set the price on orders without an amount, and a filter to show only those
  - starts from the last payment, or shows all if nothing was paid; pulling down adds the entries back to the payment before
  - filter by since last payment, this month, or chosen dates, starting with a "brought forward" line
  - plus button to add an entry (date defaults to today, description to the one set for its type)
  - edit and delete an entry, with undo after deleting
  - scroll to top and bottom buttons for long lists, also on the invoice
  - share as invoice image for a chosen date range
    - starts with the dates chosen on the entries screen, and pulls down for more the same way
    - company details as the header
    - compact table with the same columns as the entries table, and the same shaded balance lines
    - only the balance due at the bottom
    - split into several images after 25 rows
    - warn if the range has orders not priced
- import customers from contacts, from the new customer page
  - same phone number, or same name when one has no phone, counts as a duplicate and is not added
- customer details
  - name, phone, address
  - opening balance if there is one, total billed, total paid, outstanding balance, orders not priced
  - delete customer, with a warning if they still owe money

## 2. Settings tab

Most important first.

- company details (name, country, address, phone), in a card of its own at the top
  - country decides the currency and the usual phone prefix
  - default descriptions for order, payment and opening, filled in on new entries
- currency is shown only on the final amount of an invoice
- reports: opening balance or brought forward, billed, received and owed, then number of orders and not priced, for everything unless filtered by one customer or by dates
- backup, on its own page
  - back up through the share sheet, show last backup date, remind weekly
  - restore: replaces everything, after a warning and an automatic backup of current data
- deleted customers: view and restore
- language: English / Tamil
- dark mode
- app version, with the git commit it was built from
  - five quick taps turn on developer mode until the app restarts
- developer screen, only in developer mode
  - load sample data: a test company in India and 3 customers with one to two years of entries; the last restore undo brings the old data back
  - clean database: removes deleted customers and entries for good
  - wipe everything: records, settings and the undo copy, after two warnings

Backup files carry a schema version so old backups can still be restored.

## Later, if needed

- bills table and entries.bill_id, for one amount covering several orders
- adjustment entry type, for discounts and returns
