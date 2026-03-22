import "./index.css";
import { Composition } from "remotion";
import { BrasaVideo } from "./BrasaVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BrasaPromo"
        component={BrasaVideo}
        durationInFrames={1800} // 60 segundos × 30fps
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{}}
      />
    </>
  );
};
