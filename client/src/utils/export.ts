/**
 * Export utilities for downloading document content
 */

export interface ExportOptions {
  filename?: string;
  mimeType?: string;
  extension?: string;
}

/**
 * Export text content as a downloadable file
 */
export function exportText(
  content: string,
  options: ExportOptions = {}
): void {
  const {
    filename = 'document',
    mimeType = 'text/plain',
    extension = 'txt',
  } = options;

  // Create a blob with the content
  const blob = new Blob([content], { type: mimeType });
  
  // Create a temporary URL for the blob
  const url = URL.createObjectURL(blob);
  
  // Create a temporary anchor element to trigger download
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.${extension}`;
  
  // Append to body, click, and remove
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up the URL after a short delay
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Export as plain text file
 */
export function exportAsText(content: string, filename?: string): void {
  exportText(content, {
    filename: filename || 'document',
    mimeType: 'text/plain',
    extension: 'txt',
  });
}

/**
 * Export as markdown file
 */
export function exportAsMarkdown(content: string, filename?: string): void {
  exportText(content, {
    filename: filename || 'document',
    mimeType: 'text/markdown',
    extension: 'md',
  });
}

/**
 * Export as JSON file (useful for structured data)
 */
export function exportAsJSON(data: any, filename?: string): void {
  const content = JSON.stringify(data, null, 2);
  exportText(content, {
    filename: filename || 'document',
    mimeType: 'application/json',
    extension: 'json',
  });
}

