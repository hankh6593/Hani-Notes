// Gói thành lib/epub.js, chỉ tải khi mở sách EPUB.
import JSZip from 'jszip';
import DOMPurify from 'dompurify';
window.EPUB={JSZip,DOMPurify};
