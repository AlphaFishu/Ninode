// Vite compiles these as independent recovery entries, including their CSS.
declare module "*.vue?workspace-recovery" {
  const component: import("vue").Component;
  export default component;
}
