import "./styles.css";
import textSizeConfig from "./text-size.json" with { type: "json" };
import foundations from "./foundations.json" with { type: "json" };
import { defineDesignSystem } from "../../../src/platform/app/types";
import { DEFAULT_DEVICES, DEFAULT_DEVICE_ID } from "../../../src/platform/app/devices";
import { meridianIcons } from "./icons";
import NavHeader from "./components/NavHeader.vue";
import TabBar from "./components/TabBar.vue";
import Sheet from "./components/Sheet.vue";
import SheetActions from "./components/SheetActions.vue";
import ErrorPresentation from "./components/ErrorPresentation.vue";
import FullscreenLoading from "./components/FullscreenLoading.vue";
import Skeleton from "./components/Skeleton.vue";
import Toast from "./components/Toast.vue";
import { meridianCatalogNavigation, meridianCatalogShards } from "./catalog/shards";
import { meridianCatalogSearch } from "./catalog/search";

export default defineDesignSystem({
  id: "meridian-v2-ui",
  name: "Meridian Air Design System",
  version: "1.0.0",
  device: {
    safeTop: 44,
    safeBottom: 34,
    navHeight: 48,
    devices: DEFAULT_DEVICES,
    defaultDevice: DEFAULT_DEVICE_ID,
  },
  chrome: {
    NavHeader,
    TabBar,
  },
  presentation: {
    Sheet,
    SheetActions,
    ErrorPresentation,
    FullscreenLoading,
    Skeleton,
    Toast,
  },
  foundations,
  icons: meridianIcons,
  textSizeSteps: textSizeConfig.steps,
  textSizeSmallBelow: textSizeConfig.smallBelow,
  catalogNavigation: meridianCatalogNavigation,
  catalog: meridianCatalogShards,
  catalogSearch: meridianCatalogSearch,
  knowledge: "samples/meridian-v2/knowledge/design-system",
});
