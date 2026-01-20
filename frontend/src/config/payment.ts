/**
 * Payment System Configuration
 * This file centralizes all payment-related settings for easy modification.
 */

export const PAYMENT_CONFIG = {
    // Merchant Information (Displayed on Receipt)
    merchant: {
        name: "StudyAI",
        bizRegNo: "", // Enter Business Registration Number here (e.g., 123-45-67890)
        repName: "",  // Representative Name
        tel: "010-0000-0000",
    },

    // PortOne Credentials (Frontend)
    // Get these from PortOne Admin Console: https://admin.portone.io/
    portone: {
        // ⚠️ REPLACE WITH REAL KEYS FOR LIVE PAYMENT
        storeId: "store-4ff4af41-85e3-4573-9e85-1e4492da09c4", // Test Store ID
        channelKey: "channel-key-3b3a1a3a-2a2a-4b4b-8c8c-1d1d1d1d1d1d", // Test Channel Key
    },

    // Product Settings
    product: {
        id: "analysis_single",
        name: "생기부 심층 분석 (1회)",
        price: 1000, // 1000 KRW
        currency: "CURRENCY_KRW",
    }
};
