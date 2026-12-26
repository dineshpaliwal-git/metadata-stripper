# 🖼️ Image Metadata Stripper

A simple, browser-based web application that removes hidden metadata (EXIF data) from images while preserving their visual appearance.

## ✨ Features

- **Image Upload:** Upload images using file selection or drag and drop.
- **EXIF Metadata Extraction:** Read and display metadata such as camera make, camera model, date and time, and software information.
- **Metadata Removal:** Remove hidden metadata from images.
- **Image Preview:** Compare the original and processed images side by side.
- **Privacy Protection:** Helps prevent sharing sensitive information embedded in image files.
- **Download Processed Image:** Download the cleaned image without its original metadata.
- **File Information:** Display image format, dimensions, and file size.

## 🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript
- HTML Canvas API
- File API
- DataView API

## 📂 Project Structure

```text
stripper/
│
├── index.html
├── style.css
├── script.js
└── README.md
```

## 🚀 Getting Started

1. Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

2. Navigate to the project folder:

```bash
cd stripper
```

3. Open `index.html` in your browser.

No additional dependencies or installation are required.

## ⚙️ How It Works

1. The user uploads an image.
2. JavaScript reads the image file using the File API.
3. The application extracts and displays available EXIF metadata.
4. The image is drawn onto an HTML Canvas.
5. The Canvas converts the image into a new image file, excluding the original metadata.
6. The cleaned image is displayed and can be downloaded.

## 🔒 Privacy

Image processing happens directly in the browser. Images are not uploaded to an external server.

## 🎯 Project Objective

The main objective of this project is to understand image metadata, EXIF structure, JavaScript File APIs, binary data processing, and browser-based image manipulation while building a practical privacy-focused application.

## 👨‍💻 Author

**Dinesh Paliwal**

B.Tech CSE | NIT Calicut
