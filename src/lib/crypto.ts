/**
 * Crypto Layer - DayFold
 * 
 * Provides AES-GCM encryption/decryption for task data.
 * The key is stored in the IndexedDB preferences table but could be 
 * moved to a more secure location (like a user-provided password) in the future.
 */

// Key derivation and storage
const ALGORITHM = 'AES-GCM'
const KEY_USAGES: KeyUsage[] = ['encrypt', 'decrypt']

/**
 * Generate a new encryption key
 */
export async function generateKey(): Promise<CryptoKey> {
    return await window.crypto.subtle.generateKey(
        {
            name: ALGORITHM,
            length: 256,
        },
        true,
        KEY_USAGES
    )
}

/**
 * Export a key to a storable format (Raw)
 */
export async function exportKey(key: CryptoKey): Promise<Uint8Array> {
    const exported = await window.crypto.subtle.exportKey('raw', key)
    return new Uint8Array(exported)
}

/**
 * Import a key from a storable format (Raw)
 */
export async function importKey(rawKey: Uint8Array): Promise<CryptoKey> {
    return await window.crypto.subtle.importKey(
        'raw',
        rawKey.buffer as ArrayBuffer,
        ALGORITHM,
        true,
        KEY_USAGES
    )
}

/**
 * Encrypt a string using AES-GCM
 */
export async function encrypt(text: string, key: CryptoKey): Promise<{ iv: Uint8Array; data: Uint8Array }> {
    const iv = window.crypto.getRandomValues(new Uint8Array(12))
    const encodedText = new TextEncoder().encode(text)

    const encrypted = await window.crypto.subtle.encrypt(
        {
            name: ALGORITHM,
            iv: iv.buffer as ArrayBuffer,
        },
        key,
        encodedText.buffer as ArrayBuffer
    )

    return {
        iv: iv,
        data: new Uint8Array(encrypted)
    }
}

/**
 * Decrypt a buffer using AES-GCM
 */
export async function decrypt(encryptedData: Uint8Array, iv: Uint8Array, key: CryptoKey): Promise<string> {
    try {
        const decrypted = await window.crypto.subtle.decrypt(
            {
                name: ALGORITHM,
                iv: iv.buffer as ArrayBuffer,
            },
            key,
            encryptedData.buffer as ArrayBuffer
        )

        return new TextDecoder().decode(decrypted)
    } catch (err) {
        console.error('Decryption failed:', err)
        return "[Encrypted Task]"
    }
}

/**
 * Utility to convert binary data to Base64 for storage if needed
 */
export function toBase64(buffer: Uint8Array): string {
    return btoa(String.fromCharCode.apply(null, Array.from(buffer)))
}

/**
 * Utility to convert Base64 back to binary data
 */
export function fromBase64(base64: string): Uint8Array {
    const binaryString = atob(base64)
    const len = binaryString.length
    const bytes = new Uint8Array(len)
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i)
    }
    return bytes
}
