# Test cases

Run the Postman collection (`postman/HRMMS.postman_collection.json`) for the API rows. Record the real result and attach a screenshot.

| ID | Test | Expected | Postman request | Result |
| --- | --- | --- | --- | --- |
| TC01 | Register with valid details | 201, token returned | 1 / Register resident | |
| TC02 | Register with missing email | 400 | 1 / Register - missing email | |
| TC03 | Login with wrong password | 401, no token | 1 / Login wrong password | |
| TC04 | Resident calls a warden-only API | 403 | 2 / Resident creates block | |
| TC05 | Allot resident when room has space | 201 | 3 / Allot resident to room | |
| TC06 | Allot resident to a full room | 409 Room is full | allot until capacity is reached, then once more | |
| TC07 | Allot same resident twice | 409 | 3 / Allot same resident again | |
| TC08 | Rate meal with 0 or 6 | 400 | 4 / Rate with 0, Rate with 6 | |
| TC09 | Rate same meal twice | 409 | 4 / Rate same meal again | |
| TC10 | Submit complaint | status Open | 5 / Submit complaint | |
| TC11 | Warden resolves complaint | status and remark updated | 5 / Update status | |
| TC12 | Generate dues twice for a month | second run creates 0 | 6 / Generate dues again | |
| TC13 | Mark unpaid due as paid | Paid and paid_date set | 6 / Mark due paid | |
| TC14 | Resident requests dues | only own rows | 6 / List my dues | |
| TC15 | Holidays endpoint for PK | list of holidays | 4 / Pakistan holidays 2026 | |
