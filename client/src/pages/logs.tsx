import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Search, 
  AlertCircle, 
  CheckCircle2, 
  Info, 
  AlertTriangle,
  Mail,
  Server,
  Activity,
  Filter,
  Download
} from "lucide-react";
import type { Log } from "@shared/schema";

export default function Logs() {
  const [searchTerm, setSearchTerm] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const { data: logs, isLoading } = useQuery<Log[]>({
    queryKey: ["/api/logs"],
  });

  const filteredLogs = logs?.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = levelFilter === "all" || log.level === levelFilter;
    const matchesCategory = categoryFilter === "all" || log.category === categoryFilter;
    
    return matchesSearch && matchesLevel && matchesCategory;
  }) || [];

  const getLevelIcon = (level: string) => {
    switch (level) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-error" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-warning" />;
      case 'info':
        return <CheckCircle2 className="w-4 h-4 text-success" />;
      default:
        return <Info className="w-4 h-4 text-info" />;
    }
  };

  const getLevelBadge = (level: string) => {
    const variants = {
      error: "bg-red-100 text-red-800",
      warning: "bg-yellow-100 text-yellow-800",
      info: "bg-green-100 text-green-800",
    };
    
    return (
      <Badge className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
        variants[level as keyof typeof variants] || "bg-gray-100 text-gray-800"
      }`}>
        {getLevelIcon(level)}
        <span className="ml-1 capitalize">{level}</span>
      </Badge>
    );
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'email':
        return <Mail className="w-4 h-4" />;
      case 'imap':
        return <Server className="w-4 h-4" />;
      case 'campaign':
        return <Activity className="w-4 h-4" />;
      case 'system':
        return <Info className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const handleExportLogs = () => {
    if (!filteredLogs || filteredLogs.length === 0) {
      return;
    }

    const csvContent = [
      ['Data/Hora', 'Nível', 'Categoria', 'Mensagem', 'Detalhes'].join(','),
      ...filteredLogs.map(log => [
        `"${formatDateTime(log.createdAt)}"`,
        `"${log.level}"`,
        `"${log.category}"`,
        `"${log.message}"`,
        `"${log.details ? JSON.stringify(log.details) : ''}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Count logs by level
  const logCounts = logs?.reduce((acc, log) => {
    acc[log.level] = (acc[log.level] || 0) + 1;
    return acc;
  }, {} as Record<string, number>) || {};

  if (isLoading) {
    return (
      <div className="p-6" data-testid="logs-loading">
        <div className="animate-pulse space-y-6">
          <div className="h-32 bg-white rounded-xl"></div>
          <div className="h-96 bg-white rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-neutral min-h-full" data-testid="logs-page">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total de Logs</p>
                <p className="text-2xl font-bold text-gray-900 mt-2" data-testid="stat-total-logs">
                  {logs?.length || 0}
                </p>
              </div>
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Info className="text-info" size={20} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Erros</p>
                <p className="text-2xl font-bold text-gray-900 mt-2" data-testid="stat-error-logs">
                  {logCounts.error || 0}
                </p>
              </div>
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="text-error" size={20} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Avisos</p>
                <p className="text-2xl font-bold text-gray-900 mt-2" data-testid="stat-warning-logs">
                  {logCounts.warning || 0}
                </p>
              </div>
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="text-warning" size={20} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Info</p>
                <p className="text-2xl font-bold text-gray-900 mt-2" data-testid="stat-info-logs">
                  {logCounts.info || 0}
                </p>
              </div>
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="text-success" size={20} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Logs Table */}
      <Card className="bg-white shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Activity className="w-5 h-5" />
              <span>Logs do Sistema</span>
              <Badge variant="secondary" className="ml-2">
                {filteredLogs.length}
              </Badge>
            </CardTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={handleExportLogs}
              disabled={filteredLogs.length === 0}
              data-testid="button-export-logs"
            >
              <Download className="w-4 h-4 mr-2" />
              Exportar
            </Button>
          </div>
          
          {/* Filters */}
          <div className="flex items-center space-x-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-logs"
              />
            </div>
            
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-40" data-testid="select-level-filter">
                <SelectValue placeholder="Nível" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os níveis</SelectItem>
                <SelectItem value="error">Erros</SelectItem>
                <SelectItem value="warning">Avisos</SelectItem>
                <SelectItem value="info">Info</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40" data-testid="select-category-filter">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as categorias</SelectItem>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="imap">IMAP</SelectItem>
                <SelectItem value="campaign">Campanha</SelectItem>
                <SelectItem value="system">Sistema</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        
        <CardContent className="p-0">
          <ScrollArea className="h-96">
            {filteredLogs.length > 0 ? (
              <div className="divide-y divide-gray-200">
                {filteredLogs.map((log) => (
                  <div 
                    key={log.id} 
                    className="p-4 hover:bg-gray-50 transition-colors"
                    data-testid={`log-${log.id}`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        {getLevelBadge(log.level)}
                        <Badge 
                          variant="outline" 
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs"
                        >
                          {getCategoryIcon(log.category)}
                          <span className="ml-1 capitalize">{log.category}</span>
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-500">
                        {formatDateTime(log.createdAt)}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <p className="text-gray-900 font-medium">{log.message}</p>
                      
                      {log.details && (
                        <div className="bg-gray-50 p-3 rounded-lg">
                          <p className="text-sm font-medium text-gray-700 mb-1">Detalhes:</p>
                          <pre className="text-xs text-gray-600 whitespace-pre-wrap font-mono">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </div>
                      )}
                      
                      {(log.contactId || log.campaignId) && (
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          {log.contactId && (
                            <span>Contato ID: {log.contactId.slice(0, 8)}...</span>
                          )}
                          {log.campaignId && (
                            <span>Campanha ID: {log.campaignId.slice(0, 8)}...</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                {searchTerm || levelFilter !== "all" || categoryFilter !== "all" ? (
                  <>
                    <Filter className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">Nenhum log encontrado</p>
                    <p className="text-sm">Tente ajustar os filtros de busca</p>
                  </>
                ) : (
                  <>
                    <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="text-lg">Nenhum log disponível</p>
                    <p className="text-sm">Os logs de atividade aparecerão aqui</p>
                  </>
                )}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
