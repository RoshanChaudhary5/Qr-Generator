# QR Studio

A lightweight, responsive QR code generator. Create QR codes for web links in your browser and download them as PNG or SVG—no account or backend required.

## QR code

![QR code](assets/qr-code.png)

The QR image is included in this repository at `assets/qr-code.png`.

## Run locally

Open `index.html` in a modern browser. QR generation uses the `qrcode-generator` library loaded from cdnjs, so an internet connection is needed to load that library.

## Features

- Generate QR codes for HTTP and HTTPS URLs
- Preview the QR code and the link it represents
- Download as PNG or SVG, or copy the link
- Clear the input and regenerate the QR code
- Responsive layout with browser-only URL processing
