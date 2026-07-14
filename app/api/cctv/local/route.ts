import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

// Helper to recursively list all files in a directory
function getAllFiles(dirPath: string, arrayOfFiles: string[] = []): string[] {
  try {
    const files = fs.readdirSync(dirPath);

    files.forEach((file) => {
      const filePath = path.join(dirPath, file);
      if (fs.statSync(filePath).isDirectory()) {
        arrayOfFiles = getAllFiles(filePath, arrayOfFiles);
      } else {
        arrayOfFiles.push(filePath);
      }
    });
  } catch (e) {
    console.error('Error scanning directory:', dirPath, e);
  }
  return arrayOfFiles;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const filename = searchParams.get('filename');

    if (!filename) {
      return new Response('Filename/Filter is required', { status: 400 });
    }

    const captureDir = 'C:\\아카이빙 시스템\\cctv_captures';

    // Auto-create directory if missing
    if (!fs.existsSync(captureDir)) {
      fs.mkdirSync(captureDir, { recursive: true });
    }

    let targetFilePath = '';
    
    // Search key (e.g. "cam1" or "ssau-006709-ceccb" from input filter)
    const searchKey = filename.split('.')[0].toLowerCase();

    // Scan all files in directory recursively to handle HiP2P subfolders
    const allFiles = getAllFiles(captureDir);

    const matchedFiles = allFiles
      .filter(filePath => {
        const lowerPath = filePath.toLowerCase();
        const ext = path.extname(lowerPath);
        const isImage = ext === '.jpg' || ext === '.jpeg' || ext === '.png';
        
        // Match if the path contains the search key (handles UID matching or subfolders)
        return isImage && lowerPath.includes(searchKey);
      })
      .map(filePath => {
        return {
          path: filePath,
          time: fs.statSync(filePath).mtime.getTime()
        };
      })
      .sort((a, b) => b.time - a.time); // Newest first

    if (matchedFiles.length > 0) {
      targetFilePath = matchedFiles[0].path;
    } else {
      // Fallback: If no match found for searchKey, return the absolute newest image in the folder
      const allImages = allFiles
        .filter(filePath => {
          const ext = path.extname(filePath).toLowerCase();
          return ext === '.jpg' || ext === '.jpeg' || ext === '.png';
        })
        .map(filePath => ({
          path: filePath,
          time: fs.statSync(filePath).mtime.getTime()
        }))
        .sort((a, b) => b.time - a.time);

      if (allImages.length > 0) {
        targetFilePath = allImages[0].path;
      }
    }

    if (!targetFilePath) {
      return new Response('No image files found in local directory', { status: 404 });
    }

    // Verify path traversal safety
    if (!targetFilePath.startsWith(captureDir)) {
      return new Response('Access denied', { status: 403 });
    }

    const fileBuffer = fs.readFileSync(targetFilePath);
    return new Response(fileBuffer, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
      },
    });
  } catch (error: any) {
    console.error('Local CCTV API error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
