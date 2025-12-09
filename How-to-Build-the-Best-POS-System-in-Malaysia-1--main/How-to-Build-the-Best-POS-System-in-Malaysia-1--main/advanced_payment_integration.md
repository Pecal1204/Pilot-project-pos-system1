# MalaysiaDish POS: Advanced Payment Technology Integration

## 1. Introduction

This document outlines the integration of advanced payment technologies into the MalaysiaDish POS system. The goal is to provide a seamless, secure, and modern payment experience for customers while ensuring compliance with industry standards like EMV and PCI DSS. The integration covers contactless payments (NFC), biometric authentication, and mobile payment solutions, all managed through the dedicated Payment Processing Service microservice.

## 2. Payment Processing Service Architecture

The Payment Processing Service acts as the central hub for all payment-related activities within MalaysiaDish POS. It interacts with various frontend applications (POS terminals, kiosks, mobile apps) and external payment gateways/processors.

![Payment Processing Service Architecture](payment_service_architecture.png)

### 2.1 Key Components

- **Payment Method Manager**: Handles configuration and selection of available payment methods.
- **Transaction Orchestrator**: Manages the lifecycle of a payment transaction.
- **Gateway Integration Layer**: Adapters for connecting to various payment processors (e.g., Stripe, Adyen, local Malaysian gateways).
- **Tokenization Service**: Securely replaces sensitive card data with tokens.
- **EMV Kernel Interface**: Communicates with EMV-compliant hardware.
- **Biometric Authentication Module**: Interfaces with biometric sensors and validation services.
- **Security Module**: Enforces PCI DSS compliance, encryption, and fraud detection.
- **Ledger Service**: Records all financial transactions.

## 3. EMV Compliance Integration

### 3.1 EMV Overview

EMV (Europay, Mastercard, Visa) is the global standard for chip-based payment cards. Compliance ensures secure transactions by using cryptographic authentication between the card, the terminal, and the payment network.

### 3.2 Hardware Requirements

- **EMV-Certified Terminals**: All payment terminals must be certified for EMV Level 1 (physical) and Level 2 (software kernel).
- **PIN Entry Devices (PEDs)**: Secure devices for PIN entry, compliant with PCI PTS.
- **Contactless Readers**: Integrated NFC readers supporting EMV contactless specifications.

### 3.3 Software Implementation

- **EMV Kernel**: Integration with a certified EMV Level 2 kernel (either embedded in the terminal or managed by the POS application).
- **Transaction Flow**: Implement the EMV transaction flow, including Application Selection, Initiate Application Processing, Read Application Data, Offline Data Authentication, Processing Restrictions, Cardholder Verification Method (CVM), Terminal Risk Management, and Terminal Action Analysis.
- **Cryptogram Handling**: Securely process and transmit EMV cryptograms (ARQC, TC, AAC).
- **Parameter Management**: Regularly update EMV parameters (AIDs, CAPKs) via the payment gateway.

```javascript
// Simplified EMV Transaction Flow within Payment Processing Service
class EMVProcessor {
  constructor(terminalInterface, paymentGatewayAdapter) {
    this.terminal = terminalInterface;
    this.gateway = paymentGatewayAdapter;
  }

  async processChipPayment(amount, currency) {
    try {
      // 1. Initiate Transaction
      await this.terminal.initiateTransaction(amount, currency);

      // 2. Application Selection
      const selectedAID = await this.terminal.selectApplication();

      // 3. Initiate Application Processing (GPO)
      const applicationData = await this.terminal.getApplicationData(selectedAID);

      // 4. Read Application Data
      const cardData = await this.terminal.readCardData();

      // 5. Offline Data Authentication (SDA/DDA/CDA)
      const offlineAuthResult = await this.terminal.performOfflineAuthentication(cardData);

      // 6. Processing Restrictions
      await this.terminal.checkProcessingRestrictions(cardData);

      // 7. Cardholder Verification (CVM)
      const cvmResult = await this.terminal.performCardholderVerification(cardData);
      if (!cvmResult.success) {
        throw new Error("Cardholder verification failed");
      }

      // 8. Terminal Risk Management
      await this.terminal.performTerminalRiskManagement();

      // 9. Terminal Action Analysis (Generate ARQC or TC)
      const cryptogramInfo = await this.terminal.generateCryptogram();

      // 10. Online Authorization (if ARQC generated)
      let authorizationResult;
      if (cryptogramInfo.type === "ARQC") {
        authorizationResult = await this.gateway.authorizeEMVTransaction({
          amount,
          currency,
          cardData,
          cryptogram: cryptogramInfo.value,
          // ... other required data
        });

        // 11. Issuer Script Processing (if applicable)
        if (authorizationResult.issuerScripts) {
          await this.terminal.processIssuerScripts(authorizationResult.issuerScripts);
        }

        // 12. Completion (Generate TC or AAC based on authorization)
        const completionData = await this.terminal.completeTransaction(authorizationResult);
        if (completionData.type === "AAC") {
          throw new Error("Transaction declined by issuer");
        }
      } else if (cryptogramInfo.type === "TC") {
        // Offline Approval
        authorizationResult = { approved: true, transactionId: `offline_${Date.now()}` };
      } else { // AAC
        throw new Error("Transaction declined offline");
      }

      return { success: true, transactionId: authorizationResult.transactionId };

    } catch (error) {
      console.error("EMV transaction failed:", error);
      await this.terminal.cancelTransaction();
      return { success: false, error: error.message };
    }
  }
}
```

### 3.4 Security and Compliance

- **PCI DSS**: Adherence to all relevant PCI DSS requirements for handling cardholder data.
- **Point-to-Point Encryption (P2PE)**: Implement validated P2PE solutions where possible to reduce PCI scope.
- **Kernel Updates**: Maintain processes for updating the EMV kernel as required by payment schemes.

## 4. Contactless Payment Integration (NFC)

### 4.1 Technology Overview

Contactless payments utilize Near Field Communication (NFC) technology, allowing customers to pay by tapping their card, smartphone, or wearable device near a compatible reader.

### 4.2 Hardware Requirements

- **NFC-Enabled Terminals**: Payment terminals must include certified NFC readers compliant with EMV contactless specifications (Level 1 & 2).

### 4.3 Software Implementation

- **EMV Contactless Kernel**: Integration with the contactless kernel, often part of the main EMV kernel.
- **Mobile Wallet Support**: Recognize and process payments from mobile wallets (Apple Pay, Google Pay, Samsung Pay) via NFC.
- **Transaction Limits**: Adhere to contactless transaction limits (No CVM required below limit, CVM required above limit, unless using mobile CDCVM or biometric card).
- **CDCVM Support**: Implement Consumer Device Cardholder Verification Method support for mobile payments, allowing higher-value transactions without terminal CVM.

```javascript
// Simplified Contactless Transaction Flow
class ContactlessProcessor {
  constructor(terminalInterface, paymentGatewayAdapter) {
    this.terminal = terminalInterface;
    this.gateway = paymentGatewayAdapter;
  }

  async processTapPayment(amount, currency) {
    try {
      // 1. Activate NFC Reader
      await this.terminal.activateNFCReader(amount, currency);

      // 2. Detect Card/Device
      const contactlessData = await this.terminal.detectContactlessDevice();

      // 3. Process Contactless EMV Flow (similar to contact EMV but faster)
      // Includes application selection, data reading, risk management, CVM check
      const processingResult = await this.terminal.processContactlessEMV(contactlessData);

      // 4. Check CVM Requirements
      let cvmPerformed = false;
      if (processingResult.cvmRequired) {
        // Check for CDCVM (mobile device verification)
        if (processingResult.isCDCVMSupported) {
          console.log("CDCVM performed on consumer device.");
          cvmPerformed = true;
        } else {
          // Perform terminal CVM if needed (e.g., PIN for high value)
          const terminalCvmResult = await this.terminal.performCardholderVerification(processingResult.cardData);
          if (!terminalCvmResult.success) throw new Error("Terminal CVM failed");
          cvmPerformed = true;
        }
      }

      // 5. Generate Cryptogram (ARQC or TC)
      const cryptogramInfo = await this.terminal.generateContactlessCryptogram(processingResult);

      // 6. Online Authorization (if required)
      let authorizationResult;
      if (cryptogramInfo.type === "ARQC") {
        authorizationResult = await this.gateway.authorizeContactlessTransaction({
          amount,
          currency,
          contactlessData: processingResult.cardData,
          cryptogram: cryptogramInfo.value,
          cvmPerformed,
          // ... other data
        });
        if (!authorizationResult.approved) {
          throw new Error("Transaction declined by issuer");
        }
      } else { // TC (Offline Approval)
        authorizationResult = { approved: true, transactionId: `offline_contactless_${Date.now()}` };
      }

      await this.terminal.deactivateNFCReader();
      return { success: true, transactionId: authorizationResult.transactionId };

    } catch (error) {
      console.error("Contactless transaction failed:", error);
      await this.terminal.deactivateNFCReader();
      return { success: false, error: error.message };
    }
  }
}
```

### 4.4 User Experience

- **Clear Indication**: Visual cues on the terminal indicating where to tap.
- **Fast Processing**: Transactions should complete within seconds.
- **Feedback**: Audible and visual confirmation of successful tap and transaction outcome.

## 5. Biometric Authentication Integration

### 5.1 Technology Overview

Biometric authentication uses unique biological traits (fingerprint, facial recognition) for identity verification during payments. This can be implemented via biometric payment cards or customer mobile devices.

### 5.2 Biometric Payment Cards

- **Hardware**: Standard EMV terminals can typically read biometric cards; no special POS hardware is usually needed.
- **Software**: The POS system needs to correctly interpret the CVM results reported by the terminal. Biometric verification on the card replaces the need for PIN or signature, even for high-value contactless transactions.
- **Process**: The fingerprint sensor is on the card itself. The card performs the match internally and signals the CVM result (fingerprint verified) to the terminal.

### 5.3 Mobile Biometric Authentication (CDCVM)

- **Hardware**: Customer's smartphone with biometric sensors (fingerprint, face ID).
- **Software**: POS system must support CDCVM as part of the EMV contactless flow. The verification happens on the customer's device before the payment data is transmitted via NFC.
- **Process**: The POS terminal requests CVM. The mobile wallet app prompts the user for biometric authentication on their device. If successful, the device signals a successful CVM result to the terminal.

### 5.4 POS-Integrated Biometrics (Optional/Future)

- **Hardware**: POS terminals equipped with fingerprint scanners or cameras.
- **Software**: Integration with a secure biometric matching service. Requires robust security and privacy measures (PDPA compliance).
- **Process**: Customer enrolls their biometric data. During payment, the POS terminal captures the biometric data and sends it for verification. This is less common for payments due to security and infrastructure complexities but could be used for loyalty identification or staff login.

```javascript
// Handling Biometric CVM Results in Payment Processing
class BiometricHandler {
  processCVMResults(cvmResults) {
    let verificationSuccess = false;
    let methodUsed = "None";

    for (const result of cvmResults) {
      switch (result.method) {
        case "FINGERPRINT_ON_CARD":
        case "FINGERPRINT_ON_DEVICE":
        case "FACIAL_RECOGNITION_ON_DEVICE":
          if (result.outcome === "SUCCESS") {
            verificationSuccess = true;
            methodUsed = result.method;
            console.log(`Biometric verification successful: ${methodUsed}`);
            return { verificationSuccess, methodUsed }; // Biometric success overrides others
          }
          break;
        case "PIN":
        case "SIGNATURE":
          if (result.outcome === "SUCCESS") {
            verificationSuccess = true;
            methodUsed = result.method;
          }
          break;
        case "NO_CVM_REQUIRED":
          verificationSuccess = true;
          methodUsed = result.method;
          break;
      }
    }
    return { verificationSuccess, methodUsed };
  }

  // Example usage within a transaction flow
  async handlePaymentVerification(cardData) {
    const cvmResultsList = await this.terminal.getCVMResults(cardData);
    const verification = this.processCVMResults(cvmResultsList);

    if (!verification.verificationSuccess) {
      throw new Error(`Cardholder verification failed (Method: ${verification.methodUsed})`);
    }
    console.log(`Cardholder verification successful using ${verification.methodUsed}`);
    return verification;
  }
}
```

### 5.5 Security and Privacy

- **No Central Storage**: Biometric templates for payment cards are stored securely on the card itself, not centrally.
- **PDPA Compliance**: Strict adherence to Malaysian privacy laws if any biometric data is processed or stored by the POS system (unlikely for standard payment flows).
- **Secure Processing**: All biometric data handling must occur within secure, certified environments (e.g., on the card, within the mobile device's secure element).

## 6. Other Advanced Payment Methods

### 6.1 QR Code Payments

- **Integration**: Support for major Malaysian QR payment standards (e.g., DuitNow QR).
- **Dynamic QR**: Generate unique QR codes per transaction on the POS screen or payment terminal.
- **Static QR**: Allow scanning of merchant's static QR code.
- **API Integration**: Use APIs provided by QR payment providers to initiate payments and receive status updates.

```javascript
// QR Code Payment Flow
class QRCodeProcessor {
  constructor(qrProviderAdapter) {
    this.qrAdapter = qrProviderAdapter;
  }

  async generateDynamicQR(amount, currency, orderId) {
    const qrCodeData = await this.qrAdapter.createPaymentQR({
      amount,
      currency,
      orderId,
      description: `Payment for Order ${orderId}`
    });
    // Display qrCodeData.qrString or qrCodeData.qrImage on POS/Terminal
    return qrCodeData;
  }

  async checkPaymentStatus(qrCodeId) {
    return await this.qrAdapter.getPaymentStatus(qrCodeId);
  }

  // Implement polling or webhook for status updates
}
```

### 6.2 E-Wallets

- **Direct Integration**: Support for popular e-wallets in Malaysia (e.g., Touch 'n Go eWallet, GrabPay, Boost) via their respective APIs or through payment aggregators.
- **Payment Flow**: Typically involves scanning a QR code or initiating payment from the POS to the customer's e-wallet app.

## 7. Security and Compliance Summary

- **PCI DSS**: Maintain strict compliance with the Payment Card Industry Data Security Standard.
- **EMVCo Certification**: Ensure all hardware and software components meet EMVCo specifications.
- **P2PE**: Utilize Point-to-Point Encryption solutions where available.
- **Tokenization**: Never store raw cardholder data; use tokens provided by the payment gateway.
- **PDPA**: Comply with Malaysian data privacy regulations, especially concerning any customer data linked to payments.
- **Regular Audits**: Conduct periodic security audits and vulnerability assessments.
- **Secure Software Development**: Follow secure coding practices throughout the development lifecycle.

## 8. Conclusion

Integrating advanced payment technologies like EMV, contactless NFC, and biometric authentication is crucial for MalaysiaDish POS to achieve market leadership. This implementation focuses on providing a secure, compliant, and user-friendly payment experience. By leveraging the modular Payment Processing Service and adhering to strict security standards (PCI DSS, EMVCo, PDPA), the system can support a wide range of modern payment methods, enhancing customer convenience and operational efficiency for F&B businesses in Malaysia.
