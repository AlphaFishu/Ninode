import { defineComponent, h, type Component } from "vue";
import { requiredIconRoles, type IconRole } from "../../../platform/app/iconRoles";
import StarterRoleIcon from "./StarterRoleIcon.vue";

function makeRoleIcon(role: IconRole): Component {
  return defineComponent({
    name: `StarterIcon_${role.replace(/[^a-zA-Z0-9]/g, "_")}`,
    props: { size: { type: Number, default: 18 } },
    setup(props) {
      return () => h(StarterRoleIcon, { role, size: props.size });
    },
  });
}

export const starterIcons: Partial<Record<IconRole, Component>> = Object.fromEntries(
  requiredIconRoles.map((role) => [role, makeRoleIcon(role)]),
);

export { StarterRoleIcon };
