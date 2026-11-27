const { Property } = require("../models/Property");

const createProperty = async ({
  title,
  slug,
  price,
  category,
  prestation,
  city,
  address,
  surface,
  bedrooms,
  bathrooms,
  pool,
  metaTitle,
  metaDescription,
  description,
  mainImage,
  gallery,
  user,
  ownerFirstName,
  ownerLastName,
}) => {
  const property = await Property.create({
    title,
    slug,
    price,
    category,
    prestation,
    city,
    address,
    surface,
    bedrooms,
    bathrooms,
    pool,
    metaTitle,
    metaDescription,
    description,
    mainImage,
    gallery,
    user,
    ownerFirstName,
    ownerLastName,
  });

  return property;
};

module.exports = {
  createProperty,
};