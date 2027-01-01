import { Component, type ReactNode } from "react";

interface BoundaryProps {
  readonly onFail: () => void;
  readonly children: ReactNode;
}

/** Draws nothing and tells its parent when something inside breaks, so that the rest of the page stays. */
export class Boundary extends Component<BoundaryProps, { readonly hasFailed: boolean }> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  override componentDidCatch() {
    this.props.onFail();
  }

  override render() {
    return this.state.hasFailed ? null : this.props.children;
  }
}
