interface PdfViewerProps {
  fileUrl: string;
  page: number;
}

export default function PdfViewer({ fileUrl, page }: PdfViewerProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-surface">
      <div className="min-h-0 flex-1">
        <iframe
          key={`${fileUrl}-${page}`}
          title="Paper PDF"
          src={`${fileUrl}#page=${page}`}
          className="h-full w-full bg-sunken"
        />
      </div>
    </div>
  );
}
