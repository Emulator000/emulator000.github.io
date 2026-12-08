---
title: "CWD: a new document format"
date: 2020-10-29
description: "A document format built on HTML, CSS and JavaScript, packed into a single file, with a reader based on Blink."
---
Recently, I've been working on a very ambitious project: a new document format. It's essentially a PDF replacement.

CWD stands for Compact Web Document and is a powerful new multimedia document file that allows rich content such as images, video, audio, live maps and of course, text.

With CWD you can easily build your own document with HTML, CSS and JavaScript and the resulting file is a high standard and compressed portable document, readable with a CWD Reader.

Why do this? Adobe PDF is still here, and we don't need another document format! Well, I think that is not true. PDF has a lot of limitations. I suggest reading [PdfSucks on the C2 wiki](https://wiki.c2.com/?PdfSucks), it's very complete and exhaustive.

Manipulating a PDF is an absolute pain. You have to read the PDF reference carefully in order to do the things in the right way and this is not always true. Every PDF Reader will render it in a very different and specific way and the standard is now obsolete.

So here's where the idea came from. We have HTML, CSS, JS and so many technologies that are standard and more extensible. Also, a web page can hold ANY type of content today, even a PDF. You can even put a PDF inside a CWD file if you prefer!

## The format

You can open a CWD file as a ZIP file and read and extract the raw content. The result will be a set of files that a CWD Reader will merge and use for the document rendering.

You can think of it as a web page embedded in a portable file with all the benefits of a web page but the portability of a straightforward document.

Essentially, a CWD file is a ZIP file with all HTML directives and resources included. Usually a CWD Reader will read it in memory (RAM) and will render it like a browser does. In fact, the official CWD Reader renders the page with the Blink engine.

## Under the hood

For this project I used many technologies. The main ones are:

- Rust: for the CWD main core library
- C++: for the Reader
- C: for the libraries’ FFI bindings
- JavaScript: for the dynamic UI
- HTML: for page content
- CSS: for page styling

Initially I started to write a Rust library that is used for the main CWD core. It is used by any implemented Reader and handles the low-level system work. Then I started writing the CWD format reader and I used WebKit but because of MANY limitations I switched to [CEF](https://en.wikipedia.org/wiki/Chromium_Embedded_Framework) that uses [Blink](https://en.wikipedia.org/wiki/Blink_(browser_engine)), the rendering engine used by Google Chrome.

## How can we create and edit documents?

At the moment there isn't a tool to create and edit a CWD file, but a CWD Editor is in development.

In order to create a CWD file from scratch, you can simply create a ZIP file and rename it as ".cwd", the archive should include these base files:

- `cwd.html` that is the main content of the CWD file, the HTML shouldn't contain any <html> tag
    - The file should be structured like:

```html
<div class="page" size="A4" layout="portrait">
    <h1>Sample title</h1>
    <p>Sample text.</p>
</div>
```

- `cwd.toml` that contains some document meta-information:
    - The file should be structured like:

```toml
version = "1.0"
title = "A test document"
```

- `resources/cwd.css` that is the main document stylesheet with any custom rule
- You can embed as many resources as needed. Just put files inside the `resources` directory and use in the `cwd.html` or `cwd.css` with the `cwd://resources/file.ext` URL format.

## Sources

All the source code will be available to the public. It's currently hosted on GitHub. Once all the projects, like the mobile app and the site, are ready, all will be open source.

## Considerations

This is a very new and experimental format, so keep in mind that it's not a final product.
