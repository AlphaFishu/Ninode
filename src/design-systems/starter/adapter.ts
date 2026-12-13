import "./styles.css";
import foundations from "./foundations.json" with { type: "json" };
import { defineDesignSystem } from "../../platform/app/types";
import { DEFAULT_DEVICES, DEFAULT_DEVICE_ID } from "../../platform/app/devices";
import { starterIcons } from "./icons";
import NavHeader from "./components/NavHeader.vue";
import TabBar from "./components/TabBar.vue";
import Sheet from "./components/Sheet.vue";
import SheetActions from "./components/SheetActions.vue";
import ErrorPresentation from "./components/ErrorPresentation.vue";
import FullscreenLoading from "./components/FullscreenLoading.vue";
import Skeleton from "./components/Skeleton.vue";
import Toast from "./components/Toast.vue";
import { starterCatalogNavigation, starterCatalogShards } from "./catalog/shards";
import { starterCatalogSearch } from "./catalog/search";

export default defineDesignSystem({
  id: "starter",
  name: "Starter Design System",
  version: "0.1.0",
  device: {
    safeTop: 44,
    safeBottom: 34,
    navHeight: 44,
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
  icons: starterIcons,
  catalogNavigation: starterCatalogNavigation,
  catalog: starterCatalogShards,
  catalogSearch: starterCatalogSearch,
  knowledge: ".md/design-systems/starter",
});
