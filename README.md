# SignalApp - Secure Messaging Demo

A production-ready, highly secure messaging application built with **React Native** and the **Signal Protocol**. This app implements end-to-end encryption (E2EE) for private chats, group messaging, profiles, and attachments.

## 🚀 Key Features

- **End-to-End Encryption**: Implements the full Signal Protocol (X3DH & Double Ratchet) for forward-secrecy and post-compromise security.
- **Secure Group Messaging**: Uses Sender Key (SKDM) logic with automatic key rotation on membership changes.
- **Sealed Sender**: Protects sender identity and metadata using AES-256-GCM wrapping.
- **Encrypted Profiles & Attachments**: All user metadata and files are encrypted with AES-256-GCM and CBC-HMAC before upload.
- **Safety Numbers**: 60-digit fingerprinting (5200 iterations of SHA-512) and QR code verification.
- **Hardened Persistence**: SQLCipher for encrypted local database storage with PRAGMA hardening.
- **Secure Key Management**: Identity keys and sensitive materials stored in platform-specific secure enclaves (iOS Keychain / Android Keystore).
- **Dual-Mode UI**: Premium React Native interface with theme-aware Dark/Light modes.

## 🛠️ Technology Stack

- **Core**: React Native (0.72.x)
- **State Management**: Redux Toolkit & Redux Saga
- **Cryptography**: TweetNaCl, SQLCipher, HMAC, HKDF
- **Networking**: Axios (with 429/5xx retry logic), WebSockets (with exponential backoff)
- **Navigation**: React Navigation (Stack)
- **Persistence**: React Native SQLite Storage (SQLCipher), AsyncStorage, Keychain

## 📦 Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** (v18+)
- **NPM** or **Yarn**
- **Watchman** (macOS only)
- **Android Studio** (for Android development)
- **Xcode** (for iOS development, macOS only)
- **CocoaPods** (for iOS dependencies)

## ⚙️ Installation

1.  **Clone the repository and enter the directory:**

    ```bash
    cd SignalApp
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

3.  **Install iOS dependencies (macOS only):**
    ```bash
    cd ios && pod install && cd ..
    ```

## 🏃 Running the Application

1.  **Start the Metro Bundler:**

    ```bash
    npm start
    ```

2.  **Run on Android:**

    ```bash
    npm run android
    ```

3.  **Run on iOS:**
    ```bash
    npm run ios
    ```

## 📁 Project Structure

```text
SignalApp/
├── src/
│   ├── api/        # REST & WebSocket API clients
│   ├── components/ # Reusable UI components
│   ├── constants/  # Crypto, UI, and API configuration
│   ├── crypto/     # Signal Protocol implementation (Ratchet, X3DH, etc.)
│   ├── db/         # SQLCipher repositories & migrations
│   ├── hooks/      # Custom React hooks for business logic
│   ├── sagas/      # Redux Sagas for background tasks
│   ├── screens/    # Full app screens (Chat, Home, Settings, etc.)
│   └── store/      # Redux Toolkit slices and root configuration
├── App.js          # App entry and provider wrapper
└── index.js        # React Native registration
```

## 🛡️ Security Architecture

### Cryptographic Primitives

- **Identity Keys**: Ed25519 for signing and X25519 for Diffie-Hellman.
- **Key Agreement**: X3DH (Extended Triple Diffie-Hellman) for asynchronous session setup.
- **Message Encryption**: Double Ratchet (DH Ratchet + Symmetric KDF Ratchet).
- **Authentication**: HMAC-SHA256 (Encrypt-then-MAC) for attachments.
- **Data-at-Rest**: AES-256-CBC/GCM with SQLCipher page-level encryption.

### Networking

- **Auth**: Basic Auth over HTTPS with UUID/Credential pairs.
- **Real-time**: WebSocket connection for receiving encrypted envelopes.
- **Privacy**: Sealed Sender protocol to minimize server-side knowledge of sender identity.

---

_This is a demonstration project intended for educational and security research purposes._
