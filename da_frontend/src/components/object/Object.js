import React, { useMemo } from "react";
import ObjectStatus from "./ObjectStatus";
import ObjectImage from "./ObjectImage";

const Object = React.memo(({ 
  image, 
  name, 
  description, 
  date, 
  status = "online"
}) => {
  const hasImage = useMemo(() => !!image, [image]);
  const isWritings = useMemo(() => !hasImage, [hasImage]);
  const className = useMemo(
    () => `object ${isWritings ? "object--writings" : ""}`,
    [isWritings]
  );

  return (
    <div className={className}>
      <div className="object__spacer"></div>
      <div className="object__content">
        <div className="object__card">
          {isWritings ? (
            <div className="object__image-wrapper object__image-wrapper--writings">
              <div className="object__writings-background"></div>
              <div className="object__writings-title">{name}</div>
              <div className="object__writings-blur"></div>
            </div>
          ) : (
            <ObjectImage image={image} name={name} />
          )}
          <div className="object__info">
            <div className="object__name">{name}</div>
            <div className="object__description">{description}</div>
            {date && <div className="object__date">{date}</div>}
          </div>
          {hasImage && <ObjectStatus status={status} />}
        </div>
      </div>
    </div>
  );
});
Object.displayName = "Object";

export default Object;
