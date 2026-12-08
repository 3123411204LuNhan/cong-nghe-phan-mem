import * as ImagePicker from "expo-image-picker";

export const pickPhotos = async (limit = 1) => {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: limit > 1,
    selectionLimit: limit,
    quality: 0.75,
  });
  return result.canceled ? [] : result.assets;
};

export const appendPhoto = (form: FormData, field: string, asset: ImagePicker.ImagePickerAsset) => {
  if (asset.file) {
    form.append(field, asset.file);
  } else {
    const type = asset.mimeType ?? "image/jpeg";
    const name = asset.fileName ?? `photo.${type.split("/")[1] ?? "jpg"}`;
    form.append(field, { uri: asset.uri, type, name } as unknown as Blob);
  }
};
