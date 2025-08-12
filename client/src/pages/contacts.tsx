import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileUpload } from "@/components/file-upload";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Search, 
  Trash2, 
  Mail, 
  Building2,
  User,
  Download,
  Plus
} from "lucide-react";
import type { Contact } from "@shared/schema";

export default function Contacts() {
  const [searchTerm, setSearchTerm] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: contacts, isLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const deleteContactMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest('DELETE', `/api/contacts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/contacts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Contato excluído",
        description: "O contato foi removido com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao excluir",
        description: error instanceof Error ? error.message : "Falha ao excluir contato",
        variant: "destructive",
      });
    },
  });

  const filteredContacts = contacts?.filter(contact => 
    contact.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.companyName.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const handleDeleteContact = (id: string, name: string) => {
    if (window.confirm(`Tem certeza que deseja excluir o contato "${name}"?`)) {
      deleteContactMutation.mutate(id);
    }
  };

  const handleExportContacts = () => {
    if (!contacts || contacts.length === 0) {
      toast({
        title: "Nenhum contato",
        description: "Não há contatos para exportar.",
        variant: "destructive",
      });
      return;
    }

    // Create CSV content
    const headers = ['Nome da Empresa', 'Nome do Contato', 'Email', 'Data de Criação'];
    const csvContent = [
      headers.join(','),
      ...contacts.map(contact => [
        `"${contact.companyName}"`,
        `"${contact.contactName}"`,
        `"${contact.email}"`,
        `"${new Date(contact.createdAt).toLocaleDateString()}"`
      ].join(','))
    ].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `contatos_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "Exportação concluída",
      description: `${contacts.length} contatos exportados com sucesso.`,
    });
  };

  if (isLoading) {
    return (
      <div className="p-6" data-testid="contacts-loading">
        <div className="animate-pulse space-y-6">
          <div className="h-32 bg-white rounded-xl"></div>
          <div className="h-96 bg-white rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-neutral min-h-full" data-testid="contacts-page">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Import Section */}
        <div className="lg:col-span-2">
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Plus className="w-5 h-5" />
                <span>Importar Contatos</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FileUpload />
            </CardContent>
          </Card>
        </div>

        {/* Stats */}
        <div className="space-y-4">
          <Card className="bg-white shadow-sm">
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <User className="text-primary" size={24} />
                </div>
                <p className="text-2xl font-bold text-gray-900" data-testid="total-contacts">
                  {contacts?.length || 0}
                </p>
                <p className="text-sm text-gray-600">Total de Contatos</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white shadow-sm">
            <CardContent className="p-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Building2 className="text-secondary" size={24} />
                </div>
                <p className="text-2xl font-bold text-gray-900" data-testid="unique-companies">
                  {new Set(contacts?.map(c => c.companyName)).size || 0}
                </p>
                <p className="text-sm text-gray-600">Empresas Únicas</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Contacts Table */}
      <Card className="bg-white shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Mail className="w-5 h-5" />
              <span>Lista de Contatos</span>
              <Badge variant="secondary" className="ml-2">
                {filteredContacts.length}
              </Badge>
            </CardTitle>
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleExportContacts}
                disabled={!contacts || contacts.length === 0}
                data-testid="button-export-contacts"
              >
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </div>
          </div>
          <div className="flex items-center space-x-3 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar contatos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="input-search-contacts"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredContacts.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome do Contato</TableHead>
                  <TableHead>Empresa</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Data de Criação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredContacts.map((contact) => (
                  <TableRow key={contact.id} data-testid={`contact-row-${contact.id}`}>
                    <TableCell className="font-medium">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                          {contact.contactName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <span>{contact.contactName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Building2 className="w-4 h-4 text-gray-400" />
                        <span>{contact.companyName}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="text-primary hover:underline">
                          <a href={`mailto:${contact.email}`} data-testid={`email-link-${contact.id}`}>
                            {contact.email}
                          </a>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {new Date(contact.createdAt).toLocaleDateString('pt-BR')}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeleteContact(contact.id, contact.contactName)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        disabled={deleteContactMutation.isPending}
                        data-testid={`button-delete-${contact.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 text-gray-500">
              {searchTerm ? (
                <>
                  <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Nenhum contato encontrado</p>
                  <p className="text-sm">Tente ajustar sua pesquisa</p>
                </>
              ) : (
                <>
                  <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Nenhum contato cadastrado</p>
                  <p className="text-sm">Importe contatos usando o formulário acima</p>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
