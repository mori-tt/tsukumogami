// Vitest stub for *.svg imports (SVGR is a webpack-only transform).
import type { FC, SVGProps } from "react";

const SvgStub: FC<SVGProps<SVGSVGElement>> = (props) => (
  <svg data-testid="svg-stub" {...props} />
);

export default SvgStub;
