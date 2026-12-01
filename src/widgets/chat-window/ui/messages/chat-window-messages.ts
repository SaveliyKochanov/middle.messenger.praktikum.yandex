import { selectConnectionError, selectMessageGroups, type MessageGroup } from "@/entities/message";
import { Block, connect } from "@/shared/lib";
import template from "./chat-window-messages.hbs?raw";

interface Props {
  groups: MessageGroup[];
  connectionError: string;
}

class ChatWindowMessagesBase extends Block<Props> {
  static override componentName = "ChatWindowMessages";

  protected override template = template;

  protected override componentDidMount() {
    super.componentDidMount();

    queueMicrotask(() => {
      const container = this.element()?.parentElement;

      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }
}

const withMessages = connect((state) => ({
  groups: selectMessageGroups(state),
  connectionError: selectConnectionError(state),
}));

export const ChatWindowMessages = withMessages(ChatWindowMessagesBase);
