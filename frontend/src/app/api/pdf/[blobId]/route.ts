const AGGREGATOR =
  process.env.NEXT_PUBLIC_WALRUS_AGGREGATOR ??
  'https://aggregator.walrus-testnet.walrus.space';

export async function GET(
  _request: Request,
  { params }: { params: { blobId: string } }
) {
  const blobId = params.blobId;

  if (!blobId) {
    return new Response('Missing blob id', { status: 400 });
  }

  const response = await fetch(`${AGGREGATOR}/v1/blobs/${blobId}`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    return new Response('PDF not found', { status: response.status });
  }

  const pdfBuffer = await response.arrayBuffer();

  return new Response(pdfBuffer, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${blobId}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
