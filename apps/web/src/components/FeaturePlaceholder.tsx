interface FeaturePlaceholderProps {
  code: string;
  title: string;
  description: string;
  issueNumber: number;
}

export function FeaturePlaceholder({
  code,
  title,
  description,
  issueNumber,
}: FeaturePlaceholderProps) {
  return (
    <div className="space-y-4">
      <div>
        <p className="tabular-metric text-xs uppercase tracking-widest text-outline">
          {code} · Issue #{issueNumber}
        </p>
        <h1 className="font-editorial mt-1 text-3xl font-semibold text-on-surface">
          {title}
        </h1>
        <p className="mt-1 text-sm text-on-surface-variant">{description}</p>
      </div>
      <div className="rounded-md border border-dashed border-outline-variant bg-surface-container p-8 text-sm text-on-surface-variant">
        Khung điều hướng và design tokens{" "}
        <span className="font-semibold text-on-surface">Chronicle Slate</span>{" "}
        đã sẵn sàng. Màn hình này sẽ được triển khai ở Issue{" "}
        <span className="tabular-metric font-semibold text-on-surface">
          #{issueNumber}
        </span>
        .
      </div>
    </div>
  );
}
