import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Geolocation } from "@capacitor/geolocation";
import { Capacitor } from "@capacitor/core";
export async function locate() {
  if (Capacitor.isNativePlatform()) {
    let grant = await Geolocation.checkPermissions();
    if (grant.location !== "granted" && grant.coarseLocation !== "granted")
      grant = await Geolocation.requestPermissions();
    if (grant.location !== "granted" && grant.coarseLocation !== "granted")
      throw Error("GPS");
  }
  const { coords } = await Geolocation.getCurrentPosition({
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 15000,
  });
  return {
    lat: coords.latitude,
    lon: coords.longitude,
    accuracy: Math.round(coords.accuracy),
  };
}
export async function photo() {
  if (Capacitor.isNativePlatform()) {
    let grant = await Camera.checkPermissions();
    if (grant.camera !== "granted")
      grant = await Camera.requestPermissions({ permissions: ["camera"] });
    if (grant.camera !== "granted") throw Error("Cámara");
  }
  const result = await Camera.getPhoto({
    source: CameraSource.Camera,
    quality: 65,
    width: 960,
    height: 960,
    resultType: CameraResultType.DataUrl,
    webUseInput: true,
  });
  if (!result.dataUrl) throw Error("Foto");
  const img = new Image();
  img.src = result.dataUrl;
  await img.decode();
  const scale = Math.min(1, 960 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.65);
}
