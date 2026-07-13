import type { ComponentChildren } from "preact";

type Props = {
  href: string;
  class?: string;
  children: ComponentChildren;
};

export function Link({ href, class: className, children }: Props) {
  return (
    <a href={href} class={className}>
      {children}
    </a>
  );
}
