/* =========================================================
   LAHEL CIPHER
   Compact personal reversible cipher

   Login password: peng

   IMPORTANT:
   This is a custom personal-use obfuscation/cipher.
   It is not professional cryptography such as AES.
========================================================= */


/* =========================
   SETTINGS
========================= */

const LOGIN_PASSWORD = "peng";
const CIPHER_SECRET = "lahel-peng-compact-v2";

/*
    Compact output alphabet:
    each encrypted byte is represented by ONE Unicode symbol.

    U+2500 through U+25FF contains box-drawing,
    block and geometric symbols.

    For normal English/ASCII text:
    4 input characters -> 4 output symbols.
*/
const SYMBOL_BASE = 0x2500;


/* =========================
   ELEMENTS
========================= */

const loginScreen = document.getElementById("loginScreen");
const mainApp = document.getElementById("mainApp");
const loginCard = document.getElementById("loginCard");
const loginPassword = document.getElementById("loginPassword");
const loginButton = document.getElementById("loginButton");
const showPasswordButton = document.getElementById("showPasswordButton");
const loginMessage = document.getElementById("loginMessage");

const inputBox = document.getElementById("inputBox");
const outputBox = document.getElementById("outputBox");
const encryptButton = document.getElementById("encryptButton");
const decryptButton = document.getElementById("decryptButton");
const pasteButton = document.getElementById("pasteButton");
const copyButton = document.getElementById("copyButton");
const clearButton = document.getElementById("clearButton");
const lockButton = document.getElementById("lockButton");
const statusMessage = document.getElementById("statusMessage");
const statusLight = document.getElementById("statusLight");
const characterCount = document.getElementById("characterCount");


/* =========================
   LOGIN
========================= */

function login() {
    const enteredPassword = loginPassword.value;

    if (enteredPassword === LOGIN_PASSWORD) {
        loginMessage.textContent = "";
        loginScreen.classList.add("hidden");
        mainApp.classList.remove("hidden");
        loginPassword.value = "";

        setTimeout(() => {
            inputBox.focus();
        }, 100);
    } else {
        loginMessage.textContent = "ACCESS DENIED • WRONG PASSWORD";
        loginPassword.value = "";
        loginPassword.focus();

        loginCard.classList.remove("shake");
        void loginCard.offsetWidth;
        loginCard.classList.add("shake");
    }
}

loginButton.addEventListener("click", login);

loginPassword.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        login();
    }
});


/* =========================
   SHOW / HIDE PASSWORD
========================= */

showPasswordButton.addEventListener("click", function () {
    if (loginPassword.type === "password") {
        loginPassword.type = "text";
        showPasswordButton.textContent = "HIDE";
    } else {
        loginPassword.type = "password";
        showPasswordButton.textContent = "SHOW";
    }
});


/* =========================
   LOCK
========================= */

lockButton.addEventListener("click", function () {
    inputBox.value = "";
    outputBox.value = "";
    updateCharacterCount();
    setStatus("System Locked", "normal");

    mainApp.classList.add("hidden");
    loginScreen.classList.remove("hidden");

    loginPassword.value = "";
    loginPassword.focus();
});


/* =========================================================
   BYTE HELPERS
========================================================= */

function rotateLeft8(value, amount) {
    amount %= 8;

    return (
        ((value << amount) | (value >> (8 - amount))) & 255
    );
}

function rotateRight8(value, amount) {
    amount %= 8;

    return (
        ((value >> amount) | (value << (8 - amount))) & 255
    );
}

function mod256(value) {
    return ((value % 256) + 256) % 256;
}


/* =========================================================
   COMPACT SYMBOL ENCODING
========================================================= */

function byteToSymbol(byte) {
    return String.fromCodePoint(SYMBOL_BASE + byte);
}

function symbolToByte(symbol) {
    const code = symbol.codePointAt(0);
    const value = code - SYMBOL_BASE;

    if (value < 0 || value > 255) {
        throw new Error("This is not valid LAHEL Cipher text.");
    }

    return value;
}


/* =========================================================
   ENCRYPT
========================================================= */

function encryptText(originalText) {
    const encoder = new TextEncoder();
    const inputBytes = encoder.encode(originalText);

    let result = "";
    let previousEncrypted = 91;

    /*
        Every byte depends on:
        - secret
        - current position
        - previous encrypted byte
        - XOR
        - addition
        - bit rotation

        Because position and previous output are part of the
        calculation, repeated letters do not normally become
        the same encrypted symbol.
    */
    for (let i = 0; i < inputBytes.length; i++) {
        const original = inputBytes[i];

        const keyByte =
            CIPHER_SECRET.charCodeAt(i % CIPHER_SECRET.length) & 255;

        const positionMix =
            (
                i * 37 +
                keyByte * 13 +
                previousEncrypted * 7
            ) & 255;

        let value = original ^ positionMix;

        const rotation =
            ((keyByte + i + previousEncrypted) % 7) + 1;

        value = rotateLeft8(value, rotation);

        value =
            (
                value +
                keyByte +
                i * 17 +
                previousEncrypted
            ) & 255;

        result += byteToSymbol(value);

        previousEncrypted = value;
    }

    return result;
}


/* =========================================================
   DECRYPT
========================================================= */

function decryptText(encryptedText) {
    if (encryptedText.length === 0) {
        return "";
    }

    const encryptedBytes = [];

    for (const symbol of encryptedText) {
        encryptedBytes.push(symbolToByte(symbol));
    }

    const decrypted = new Uint8Array(encryptedBytes.length);

    let previousEncrypted = 91;

    for (let i = 0; i < encryptedBytes.length; i++) {
        const encryptedValue = encryptedBytes[i];

        const keyByte =
            CIPHER_SECRET.charCodeAt(i % CIPHER_SECRET.length) & 255;

        const rotation =
            ((keyByte + i + previousEncrypted) % 7) + 1;

        let value =
            mod256(
                encryptedValue -
                keyByte -
                i * 17 -
                previousEncrypted
            );

        value = rotateRight8(value, rotation);

        const positionMix =
            (
                i * 37 +
                keyByte * 13 +
                previousEncrypted * 7
            ) & 255;

        value = value ^ positionMix;

        decrypted[i] = value;

        previousEncrypted = encryptedValue;
    }

    try {
        const decoder = new TextDecoder("utf-8", { fatal: true });
        return decoder.decode(decrypted);
    } catch {
        throw new Error("Encrypted text is incorrect or damaged.");
    }
}


/* =========================================================
   ENCRYPT BUTTON
========================================================= */

encryptButton.addEventListener("click", function () {
    const text = inputBox.value;

    if (text.length === 0) {
        outputBox.value = "";
        setStatus("Write something first", "error");
        inputBox.focus();
        return;
    }

    try {
        outputBox.value = encryptText(text);
        setStatus("Encryption Complete", "success");
    } catch (error) {
        outputBox.value = "";
        setStatus("Encryption Failed", "error");
        console.error(error);
    }
});


/* =========================================================
   DECRYPT BUTTON
========================================================= */

decryptButton.addEventListener("click", function () {
    const text = inputBox.value;

    if (text.length === 0) {
        outputBox.value = "";
        setStatus("Paste encrypted text first", "error");
        inputBox.focus();
        return;
    }

    try {
        outputBox.value = decryptText(text);
        setStatus("Decryption Complete", "success");
    } catch (error) {
        outputBox.value = "";
        setStatus(error.message, "error");
    }
});


/* =========================================================
   COPY
========================================================= */

copyButton.addEventListener("click", async function () {
    const text = outputBox.value;

    if (text.length === 0) {
        setStatus("Nothing to copy", "error");
        return;
    }

    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
        } else {
            fallbackCopy(text);
        }

        setStatus("Copied to Clipboard", "success");
    } catch {
        fallbackCopy(text);
        setStatus("Copied to Clipboard", "success");
    }
});

function fallbackCopy(text) {
    const temp = document.createElement("textarea");

    temp.value = text;
    temp.style.position = "fixed";
    temp.style.opacity = "0";

    document.body.appendChild(temp);
    temp.select();
    document.execCommand("copy");
    temp.remove();
}


/* =========================================================
   PASTE
========================================================= */

pasteButton.addEventListener("click", async function () {
    try {
        if (!navigator.clipboard || !navigator.clipboard.readText) {
            throw new Error();
        }

        const text = await navigator.clipboard.readText();
        inputBox.value = text;

        updateCharacterCount();
        setStatus("Clipboard Pasted", "success");
    } catch {
        inputBox.focus();

        setStatus(
            "Browser blocked Paste button — press Ctrl + V",
            "error"
        );
    }
});


/* =========================================================
   CLEAR
========================================================= */

clearButton.addEventListener("click", function () {
    inputBox.value = "";
    outputBox.value = "";

    updateCharacterCount();
    setStatus("Cleared", "normal");

    inputBox.focus();
});


/* =========================================================
   CHARACTER COUNTER
========================================================= */

function updateCharacterCount() {
    const length = inputBox.value.length;

    characterCount.textContent =
        length +
        (length === 1 ? " character" : " characters");
}

inputBox.addEventListener("input", updateCharacterCount);


/* =========================================================
   STATUS
========================================================= */

function setStatus(text, type) {
    statusMessage.textContent = text;

    if (type === "success") {
        statusLight.style.background = "#00f7ff";
        statusLight.style.boxShadow = "0 0 10px #00f7ff";
        statusMessage.style.color = "#56cce8";
    } else if (type === "error") {
        statusLight.style.background = "#ff315f";
        statusLight.style.boxShadow = "0 0 10px #ff315f";
        statusMessage.style.color = "#ff6684";
    } else {
        statusLight.style.background = "#008cff";
        statusLight.style.boxShadow = "0 0 10px #008cff";
        statusMessage.style.color = "#506d82";
    }
}


/* =========================
   START
========================= */

updateCharacterCount();
loginPassword.focus();
