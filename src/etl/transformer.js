export function transformMongoToString(mongoDocuments) {
  return mongoDocuments.map((doc) => {
    const transformed = { mongo_id: String(doc._id) };

    for (const [key, value] of Object.entries(doc)) {
      if (key !== '_id') {
        transformed[key] =
          value === null || value === undefined ? '' : String(value);
      }
    }

    return transformed;
  });
}
