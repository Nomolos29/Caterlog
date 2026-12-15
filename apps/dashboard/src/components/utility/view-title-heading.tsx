interface ViewTitleHeadingProps {
  titleHeading: string,
  description: string,
  size?: 'sm' | 'md' | 'lg'
}

const ViewTitleHeading = ({
  titleHeading,
  description,
  size,
}: ViewTitleHeadingProps) => {
  return (
    <div>
      <h1
        className={`font-bold text-gray-900
          ${
            size === "sm"
              ? "text-sm"
              : size === "md"
                ? "text-base"
                : size === "lg" && "text-xl sm:text-2xl tracking-tight"
          }
        `}
      >
        {titleHeading}
      </h1>
      <p
        className={`text-gray-500 ${size === "lg" ? "text-xs sm:text-sm mt-1" : "text-xs max-w-2xl"}`}
      >
        {description}
      </p>
    </div>
  );
};

export default ViewTitleHeading