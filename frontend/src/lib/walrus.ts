import type { UploadResult, WalrusConfig } from '@/types';

const PUBLISHER =
  process.env.NEXT_PUBLIC_WALRUS_PUBLISHER ??
  'https://publisher.walrus-testnet.walrus.space';
const AGGREGATOR =
  process.env.NEXT_PUBLIC_WALRUS_AGGREGATOR ??
  'https://aggregator.walrus-testnet.walrus.space';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const DEFAULT_EPOCHS = 1;

type WalrusStoreResponse =
  | {
      newlyCreated: {
        blobObject: {
          blobId: string;
        };
      };
    }
  | {
      alreadyCertified: {
        blobId: string;
      };
    };

function parseWalrusStoreResponse(data: WalrusStoreResponse): UploadResult {
  if ('newlyCreated' in data) {
    return {
      blobId: data.newlyCreated.blobObject.blobId,
      epochsCertified: DEFAULT_EPOCHS,
    };
  }

  return {
    blobId: data.alreadyCertified.blobId,
    epochsCertified: DEFAULT_EPOCHS,
  };
}

/**
 * WalrusService — decentralized storage for PDF papers.
 * Wraps Walrus Publisher/Aggregator API.
 */
export class WalrusService {
  private publisherUrl: string;
  private aggregatorUrl: string;

  constructor(config?: Partial<WalrusConfig>) {
    this.publisherUrl = config?.publisherUrl ?? PUBLISHER;
    this.aggregatorUrl = config?.aggregatorUrl ?? AGGREGATOR;
  }

  /**
   * Upload a file to Walrus.
   */
  async upload(file: File, maxSize = MAX_FILE_SIZE): Promise<UploadResult> {
    if (file.size > maxSize) {
      throw new Error(`File too large. Max size: ${maxSize / 1024 / 1024}MB`);
    }

    if (!file.type.includes('pdf')) {
      throw new Error('Only PDF files are accepted.');
    }

    const response = await fetch(
      `${this.publisherUrl}/v1/blobs?epochs=${DEFAULT_EPOCHS}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': file.type || 'application/pdf',
        },
        body: file,
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Walrus upload failed (${response.status}): ${errorText}`
      );
    }

    const data = (await response.json()) as WalrusStoreResponse;
    return parseWalrusStoreResponse(data);
  }

  /**
   * Upload with progress tracking via XHR.
   */
  async uploadWithProgress(
    file: File,
    onProgress: (percent: number) => void
  ): Promise<UploadResult> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText) as WalrusStoreResponse;
          resolve(parseWalrusStoreResponse(data));
        } else {
          reject(
            new Error(
              `Upload failed (${xhr.status}): ${xhr.responseText || 'Unknown error'}`
            )
          );
        }
      };

      xhr.onerror = () => reject(new Error('Network error during upload'));
      xhr.open('PUT', `${this.publisherUrl}/v1/blobs?epochs=${DEFAULT_EPOCHS}`);
      xhr.setRequestHeader('Content-Type', file.type || 'application/pdf');
      xhr.send(file);
    });
  }

  /**
   * Download a file from Walrus.
   */
  async download(blobId: string): Promise<ArrayBuffer> {
    const response = await fetch(`${this.aggregatorUrl}/v1/blobs/${blobId}`);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('File not found on Walrus.');
      }
      throw new Error(`Walrus download failed (${response.status})`);
    }

    return response.arrayBuffer();
  }

  /**
   * Check blob metadata (exists + size).
   */
  async getBlobInfo(
    blobId: string
  ): Promise<{ available: boolean; size?: number }> {
    try {
      const response = await fetch(`${this.aggregatorUrl}/v1/blobs/${blobId}`, {
        method: 'HEAD',
      });
      return {
        available: response.ok,
        size: parseInt(response.headers.get('content-length') ?? '0', 10) || undefined,
      };
    } catch {
      return { available: false };
    }
  }

  /**
   * Check if a blob still exists on Walrus.
   */
  async checkBlobExists(blobId: string): Promise<boolean> {
    const info = await this.getBlobInfo(blobId);
    return info.available;
  }

  /**
   * Generate a public URL for a Walrus blob.
   */
  blobUrl(blobId: string): string {
    return `${this.aggregatorUrl}/v1/blobs/${blobId}`;
  }
}

// Singleton instance — used across the app
export const walrusService = new WalrusService();

// Backward-compatible named exports
export const uploadToWalrus = (file: File) => walrusService.upload(file);
export const uploadToWalrusWithProgress = (
  file: File,
  onProgress: (percent: number) => void
) => walrusService.uploadWithProgress(file, onProgress);
export const downloadFromWalrus = (blobId: string) =>
  walrusService.download(blobId);
export const walrusBlobUrl = (blobId: string) => walrusService.blobUrl(blobId);
export const walrusPdfViewerUrl = (blobId: string) =>
  `/api/pdf/${encodeURIComponent(blobId)}`;
