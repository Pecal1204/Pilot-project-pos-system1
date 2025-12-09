# Malaysian POS System Compliance Requirements

## Tax Compliance

### Sales and Service Tax (SST)

- **SST Registration**: System should store and display the business's SST registration number
- **Tax Calculation**: Accurate 6% service tax or sales tax (5-10% depending on items) calculations
- **Tax Reporting**: Generate reports for SST filing periods
- **Tax Exemptions**: Support for tax-exempt items and customers

### Invoicing Requirements

- Proper tax invoice format according to Malaysian Customs requirements
- Sequential invoice numbering
- Business name, address, and SST registration number
- Date of supply and invoice date
- Itemized list with prices and tax amounts
- Total amount payable
- The words "Tax Invoice" prominently displayed

## Data Protection

### Personal Data Protection Act (PDPA)

- Customer consent mechanisms for data collection
- Secure storage of personal information
- Data retention policies
- Access controls for customer data
- Privacy policy documentation

## Receipt Requirements

### Minimum Receipt Information

- Business name and address
- GST/SST registration number (if applicable)
- Receipt number (sequential)
- Date and time of transaction
- Method of payment
- Itemized purchases with prices
- Total amount
- Return/exchange policy

## Payment Integration Requirements

### Bank Negara Malaysia (BNM) Compliance

- Secure storage of payment information
- PCI DSS compliance for card payments
- Support for Malaysian payment methods

### QR Payment Standards

- DuitNow QR compliance
- Support for standardized Malaysian QR code format

## Reporting Requirements

### Financial Reporting

- Daily sales reports
- Periodic tax reports
- Audit trail capabilities
- Inventory movement reports

### Electronic Record Keeping

- Minimum 7-year record retention
- Searchable transaction history
- Secure backup procedures

## Localization Requirements

### Multi-language Support

- Bahasa Malaysia
- English
- Chinese (Simplified/Traditional)
- Tamil (optional but recommended)

### Currency Handling

- Malaysian Ringgit (MYR) as primary currency
- Proper decimal handling (2 decimal places)
- Support for cash denominations used in Malaysia

## Industry-Specific Requirements

### F&B Establishments

- Service charge calculations
- Menu item customizations
- Table management

### Retail

- Barcode standard compatibility
- Inventory tracking
- Promotion and discount handling

## System Requirements for Malaysian Operations

### Reliability Features

- Offline operation capability
- Power outage handling
- Data synchronization when connection is restored
- Automated backups

### Business Hours Support

- 24/7 operation capability
- Support for Malaysian holidays and business hours
- Time zone configuration (MYT - UTC+8)
