import React from "react";

const ObjectImage = React.memo(({ image, name }) => {
  return (
    <div className="object__image-wrapper">
      <img className="object__image" src={image} alt={name} />
    </div>
  );
});
ObjectImage.displayName = "ObjectImage";

export default ObjectImage;

