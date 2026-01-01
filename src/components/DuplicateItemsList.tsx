import React from 'react';
import './DuplicateItemsList.css';

interface DuplicateItem {
  section: string;
  content: string;
  item: string;
}

interface DuplicateItemsListProps {
  items: DuplicateItem[];
}

const DuplicateItemsList: React.FC<DuplicateItemsListProps> = ({ items }) => {
  return (
    <div className="duplicate-items-list">
      {items.map((item, index) => (
        <div key={index} className="duplicate-item">
          <div className="item-header">
            <span className="section-badge">{item.section}</span>
          </div>
          <div className="item-content">
            <div className="item-label">项目:</div>
            <div className="item-value">{item.item}</div>
          </div>
          <div className="item-content">
            <div className="item-label">重复内容:</div>
            <div className="item-value duplicate-content">{item.content}</div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default DuplicateItemsList;

