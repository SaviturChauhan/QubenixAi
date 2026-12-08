import { Component } from "react";
import Button from "./Button";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected rendering error occurred.",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
          <div className="qubenix-card max-w-md w-full p-6 text-center space-y-4">
            <div className="h-10 w-10 rounded-lg bg-[#18181B] text-white flex items-center justify-center mx-auto text-sm font-semibold">
              !
            </div>
            <div>
              <h1 className="text-base font-semibold text-[#09090B]">
                Something went wrong
              </h1>
              <p className="text-xs text-[#71717A] mt-1 leading-relaxed">
                {this.state.errorMessage}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Button
                size="sm"
                onClick={() => window.location.assign("/")}
              >
                Reload Workspace
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
