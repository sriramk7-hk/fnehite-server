import { Schema } from 'mongoose';

export const globalDecimalTransformer = (schema: Schema) => {
  const transform = (doc: any, ret: any) => {
    for (const key in ret) {
      // Check if the value exists and is a Decimal128 instance
      if (ret[key] && typeof ret[key] === 'object' && ret[key]._bsontype === 'Decimal128') {
        ret[key] = parseFloat(ret[key].toString());
      }
    }
    return ret;
  };

  // Set the transform for both toJSON and toObject
  schema.set('toJSON', { transform, virtuals: true, });

  schema.set('toObject', { transform, virtuals: true, });
};