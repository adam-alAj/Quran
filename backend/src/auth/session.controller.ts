import { Controller, Get, SetMetadata } from "@nestjs/common";
import { ApiBearerAuth, ApiOkResponse, ApiTags } from "@nestjs/swagger";
import {
  PUBLIC_ROUTE_KEY,
  ROUTE_ACTION,
  ROUTE_ACTION_KEY,
} from "./route-permissions.js";

@Controller("session")
@ApiTags("session")
export class SessionController {
  @Get("current")
  @SetMetadata(PUBLIC_ROUTE_KEY, false)
  @SetMetadata(ROUTE_ACTION_KEY, ROUTE_ACTION.LEARNER_ME_ACCESS)
  @ApiBearerAuth()
  @ApiOkResponse({
    schema: {
      type: "object",
      properties: { authenticated: { type: "boolean" } },
    },
  })
  current() {
    return { authenticated: true };
  }
}
