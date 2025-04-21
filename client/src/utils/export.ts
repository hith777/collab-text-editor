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

/**
 * Import utilities for reading file content
 */

export interface ImportResult {
  content: string;
  filename: string;
  fileType: string;
}

/**
 * Read file content as text
 */
export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const result = e.target?.result;
      if (result === null || result === undefined) {
        reject(new Error('Failed to read file: result is null or undefined'));
        return;
      }
      
      // Handle both string and ArrayBuffer results
      if (typeof result === 'string') {
        resolve(result);
      } else if (result instanceof ArrayBuffer) {
        // Convert ArrayBuffer to string
        const decoder = new TextDecoder('utf-8');
        const text = decoder.decode(result);
        resolve(text);
      } else {
        // Try to convert to string
        try {
          resolve(String(result));
        } catch (error) {
          reject(new Error('Failed to convert file content to text'));
        }
      }
    };
    
    reader.onerror = (error) => {
      reject(new Error(`Error reading file: ${error}`));
    };
    
    reader.onabort = () => {
      reject(new Error('File reading was aborted'));
    };
    
    // Read as text with UTF-8 encoding
    reader.readAsText(file, 'UTF-8');
  });
}

/**
 * Import file and return its content
 */
export async function importFile(file: File): Promise<ImportResult> {
  const content = await readFileAsText(file);
  const filename = file.name;
  const fileType = file.type || 'text/plain';
  
  return {
    content,
    filename,
    fileType,
  };
}

/**
 * Trigger file input dialog and return selected file
 */
export function triggerFileInput(
  accept: string = '.txt,.md,.json,text/*'
): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0] || null;
      document.body.removeChild(input);
      resolve(file);
    };
    
    input.oncancel = () => {
      document.body.removeChild(input);
      resolve(null);
    };
    
    document.body.appendChild(input);
    input.click();
  });
}

