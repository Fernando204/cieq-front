import type { ReactNode } from "react";

interface Props { img?: string; pro?: boolean; title: string; desc: ReactNode; actions?: ReactNode }

export function PageHeader({ img, pro, title, desc, actions }: Props) {
  return (
    <header className={`ph${img ? " ph--cover" : ""}${pro ? " ph--pro" : ""}`}>
      {img && <img src={img} alt="" className="ph__img" />}
      <div className="ph__copy"><h1 className="ph__title">{title}</h1><p className="ph__desc">{desc}</p></div>
      {actions && <div className="ph__actions">{actions}</div>}
    </header>
  );
}

export function Page({ id, group, title, children }: { id: string; group: string; title: string; children: ReactNode }) {
  return <section className="page is-on" id={`p-${id}`} data-page={id} data-group={group} data-title={title}>{children}</section>;
}
