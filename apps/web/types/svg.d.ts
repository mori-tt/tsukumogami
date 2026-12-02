/**
 * Type declaration for SVG files imported from public/yokai/
 * via @svgr/webpack. Each import returns a React functional component.
 */
declare module "*.svg" {
  import type { FC, SVGProps } from "react";
  const ReactComponent: FC<SVGProps<SVGSVGElement>>;
  export default ReactComponent;
  export { ReactComponent };
}
