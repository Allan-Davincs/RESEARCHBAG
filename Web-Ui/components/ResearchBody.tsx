import Markdown from 'react-markdown';

export function ResearchBody({ content }: { content: string }) {
  return <div className="research-markdown"><Markdown skipHtml disallowedElements={['img']} components={{ a: props => <a {...props} target="_blank" rel="noopener noreferrer" /> }}>{content}</Markdown></div>;
}
