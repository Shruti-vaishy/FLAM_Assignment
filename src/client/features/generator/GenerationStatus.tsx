import { InlineAlert } from "../../lib/ui/InlineAlert";

type GenerationStatusProps = {
  isLoading: boolean;
  hasData: boolean;
  isRefining: boolean;
  isContinuing: boolean;
};

export const GenerationStatus = ({
  isLoading,
  hasData,
  isRefining,
  isContinuing
}: GenerationStatusProps) => {
  if (!isLoading) {
    return null;
  }

  return (
    <InlineAlert
      title={
        isRefining
          ? "Applying your refinement"
          : isContinuing
            ? "Generating the next batch"
            : hasData
              ? "Generating a replacement study set"
              : "Generating your study set"
      }
      tone="info"
    >
      {hasData
        ? "The current study set will stay visible unless the new response validates successfully."
        : "This usually takes a few seconds. The app will validate the model response before showing it."}
    </InlineAlert>
  );
};
