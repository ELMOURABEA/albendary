// @ts-check
import { appRoot } from "@prisma/composer";
import bendaryphService from "./service.mjs";

export default appRoot("prisma-postgres-carmine-xylophone", ({ provision }) => {
  provision(bendaryphService);
});
