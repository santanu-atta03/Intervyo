import React from "react";
import { Composition } from "remotion";
import { IntervyoAd, INTERVYO_AD_DURATION } from "./compositions/IntervyoAd";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="IntervyoAd"
      component={IntervyoAd}
      durationInFrames={INTERVYO_AD_DURATION}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ mb: 10 }}
    />
  </>
);
